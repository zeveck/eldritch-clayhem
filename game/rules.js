// game/rules.js: an online match, for the game and the server alike
// (design/GAME_DESIGN.md, "Online play"). Wraps the fight (rules/sim.js, the
// same one the local modes use) with what comes before it: picking and loading.
//   pick   each player chooses a god and a colour and locks it
//   load   the VS screen: each side says when its art and sounds are in
//   fight  best of 3, 99 s, stepped by the sim
// Everything a player does travels as one number a frame, 0 to 255 ("the wire"
// below). The state is plain data and whole numbers: netplay copies it, replays
// it and sums it. No DOM, no clocks, nothing outside the state.

import { createMatch, step as simStep } from './rules/sim.js';
import { B } from './rules/consts.js';
import { RULES_ID } from './rules/version.js';

const FPS = 60;
export const GODS = ['cthulhu', 'dagon', 'shub', 'shoggoth', 'migo', 'elderthing', 'nyarlathotep', 'king', 'yogsothoth'];
export const ONLINE_STAGES = ['rlyeh', 'innsmouth', 'woods', 'mountains', 'yuggoth', 'library', 'church', 'carcosa', 'gate'];
export const PICK_SECONDS = 90;   // then a player is locked on what they have highlighted
export const PICK_WARNING = 10;   // the last seconds of it, counted down
export const LOAD_SECONDS = 15;   // then the fight starts whoever has loaded

// ───────────────────────────── the wire ─────────────────────────────
// 0 is nothing pressed in every phase, and 253, 254, 253… is leaving in every phase.
//   pick   1-72: god (9) × colour (2) × locked (2) × seen that god's Horror finish (2)
//   load   252: loaded
//   pick, load   73: this player's tab is hidden; 74: it's back (as is any pick, or "loaded")
//   fight  0-251: 28 button sets × 9 directions

export const LOADED = 252;
export const LEAVE = [253, 254];
export const LEAVE_FRAMES = 8;
export const AWAY = 73;
export const BACK = 74;

// god: an id or its index in GODS. color: 0 (its own) or 1 (the other one).
export function packPick({ god, color = 0, locked = false, seen = false }) {
  const g = typeof god === 'number' ? god : GODS.indexOf(god);
  if (!GODS[g]) throw new Error(`packPick: unknown god ${god}`);
  return 1 + g * 8 + (color ? 4 : 0) + (locked ? 2 : 0) + (seen ? 1 : 0);
}
// → { god: index, color: 0 | 1, locked, seen }, or null when it isn't a pick.
export function unpackPick(v) {
  if (!(v >= 1 && v <= 72)) return null;
  const n = v - 1;
  return { god: n >> 3, color: (n >> 2) & 1, locked: !!(n & 2), seen: !!(n & 1) };
}

const ATTACKS = B.L | B.M | B.H | B.E;
const DIRS = [0, B.UP, B.UP | B.RIGHT, B.RIGHT, B.DOWN | B.RIGHT, B.DOWN, B.DOWN | B.LEFT, B.LEFT, B.UP | B.LEFT];
// The 28 button sets: the 16 of Light, Medium, Heavy, Eldritch; Throw, Madness,
// Snap Out, Dash alone; Dash with each of the other seven; a spare (nothing).
const SETS = [];
for (let i = 0; i < 16; i++) SETS.push((i & 1 ? B.L : 0) | (i & 2 ? B.M : 0) | (i & 4 ? B.H : 0) | (i & 8 ? B.E : 0));
SETS.push(B.THROW, B.MAD, B.SNAP, B.DASH);
for (const b of [B.L, B.M, B.H, B.E, B.THROW, B.MAD, B.SNAP]) SETS.push(B.DASH | b);
const SPARE = SETS.length;
const BUTTONS = ATTACKS | B.THROW | B.MAD | B.SNAP | B.DASH;
const fits = (buttons) => SETS.includes(buttons);

function dirIndex(bits) { // opposites cancel, as the sim's toNumpad does
  const x = (bits & B.RIGHT ? 1 : 0) - (bits & B.LEFT ? 1 : 0), y = (bits & B.UP ? 1 : 0) - (bits & B.DOWN ? 1 : 0);
  return DIRS.indexOf((x > 0 ? B.RIGHT : x < 0 ? B.LEFT : 0) | (y > 0 ? B.UP : y < 0 ? B.DOWN : 0));
}
// A set of buttons that fits → its number. A device's own bits go through createPacker.
export function packButtons(bits) {
  const set = SETS.indexOf(bits & BUTTONS);
  if (set < 0) throw new Error(`packButtons: ${bits} doesn't fit (createPacker drops what doesn't)`);
  return set * 9 + dirIndex(bits);
}
// A number → the sim's 12 bits. The spare set and 252-255 are nothing pressed.
export function unpackButtons(v) {
  const set = Math.trunc(v / 9);
  return set < SPARE ? SETS[set] | DIRS[v % 9] : 0;
}

// What a device holds (12 bits, B in rules/consts.js) → what is sent, frame by frame.
// Not every set of buttons fits. With two or more attacks held Dash is dropped;
// otherwise the newest press is kept. A dropped button stays dropped until it is
// let go, so nothing that comes back ever looks like a second press.
//   v = packer.pack(bits); if (np.tick(v)) packer.sent();
export function createPacker() {
  let kept = 0;      // the buttons sent last frame
  let dropped = 0;   // held, but not sent until let go
  let age = {};      // button → frames held
  let next = null;
  // Pressed on the same frame: this one wins.
  const FIRST = [B.SNAP, B.MAD, B.THROW, B.H, B.E, B.M, B.L, B.DASH];
  return {
    pack(bits) {
      const held = bits & BUTTONS;
      dropped &= held; // let go: its next press counts (also on a frame netplay held)
      let want = held & ~dropped;
      const attacks = FIRST.filter((b) => want & b & ATTACKS).length;
      if (attacks > 1) want &= ~B.DASH;
      if (!fits(want)) {
        const ageOf = (b) => (kept & b ? age[b] : 0);
        const order = FIRST.filter((b) => want & b).sort((a, b) => ageOf(a) - ageOf(b) || FIRST.indexOf(a) - FIRST.indexOf(b));
        want = 0;
        for (const b of order) if (fits(want | b)) want |= b;
      }
      next = { want, dropped: held & ~want };
      return packButtons(want | (bits & (B.UP | B.DOWN | B.LEFT | B.RIGHT)));
    },
    sent() {
      if (!next) return;
      const a = {};
      for (const b of FIRST) if (next.want & b) a[b] = kept & b ? age[b] + 1 : 1;
      age = a; kept = next.want; dropped = next.dropped; next = null;
    },
    reset() { kept = 0; dropped = 0; age = {}; next = null; },
  };
}

// One player's side of the wire for a whole match: call tick() where the game
// would call np.tick(), every fixed step; it sends what the phase needs.
//   buttons  the device's 12 bits, quick taps included (clear those only when it returned true)
//   pick     { god, color, locked, seen }, or null before anything is highlighted
//   loaded   both gods, the stage and the sounds are in
//   away     the page is hidden
// Returns what np.tick() returned: false when this frame was held.
export function createSender() {
  const packer = createPacker();
  let leaving = 0;
  const value = (state, { buttons = 0, pick = null, loaded = false, away = false }, you) => {
    if (leaving) return LEAVE[leaving & 1];
    if (state.phase === 'pick') return away ? AWAY : pick ? packPick(pick) : state.pick[you].away ? BACK : 0;
    if (state.phase === 'load') return away ? AWAY : loaded ? LOADED : state.pick[you].away ? BACK : 0;
    // The first frames of a fight may be a wrong guess that it had started (a replay
    // goes back 12 at most), and the intro ignores presses: nothing is sent in them.
    if (state.sim.frame < 16) return 0;
    return packer.pack(buttons);
  };
  return {
    tick(np, what = {}) {
      if (!np.state) return false;
      const ok = np.tick(value(np.state, what, np.you));
      if (ok) { if (leaving) leaving++; else packer.sent(); }
      return ok;
    },
    // Leave on purpose: keep ticking until 'end' (1 s at most), then np.leave().
    leave() { if (!leaving) leaving = 1; },
    get leaving() { return leaving > 0; },
    // For a rematch.
    reset() { leaving = 0; packer.reset(); },
  };
}

// ───────────────────────────── the match ─────────────────────────────

// Bots (and the version check) pick 'a' and 'b': straight into a fight.
const LETTERS = { a: 'cthulhu', b: 'shoggoth' };

function init(seed, picks) {
  const s = {
    rulesId: RULES_ID, seed: seed >>> 0, stage: ONLINE_STAGES[(seed >>> 0) % ONLINE_STAGES.length],
    phase: 'pick', t: 0,
    // t: frames of the 90 s used. auto: the limit locked it. sent: anything highlighted yet.
    pick: [0, 1].map(() => ({ god: 0, color: 0, locked: false, seen: false, sent: false, auto: false, away: false, t: 0 })),
    loaded: [false, false],
    fighters: null,        // once both are locked: [{ god: id, color, changed }, …], as they're shown
    leave: [{ last: 0, n: 0 }, { last: 0, n: 0 }],
    left: -1,              // who left on purpose: 0, 1, or 2 for both at once
    hurt: [false, false],  // has lost any health this match (for "Flawless sanity!")
    sim: null,             // the fight (rules/sim.js), from its first frame
  };
  if (picks && LETTERS[picks[0]] && LETTERS[picks[1]]) {
    for (const i of [0, 1]) s.pick[i].god = GODS.indexOf(LETTERS[picks[i]]);
    showdown(s);
    startFight(s);
  }
  return s;
}

function showdown(s) {
  s.fighters = s.pick.map((p) => ({ god: GODS[p.god], color: p.color, changed: false }));
  const [a, b] = s.fighters;
  if (a.god === b.god && a.color === b.color) { b.color = 1 - b.color; b.changed = true; }
}

function startFight(s) {
  s.phase = 'fight'; s.t = 0;
  s.sim = createMatch({
    p1: s.fighters[0].god, p2: s.fighters[1].god, seed: s.seed, mode: 'versus', rounds: 3, timer: 99,
    horrorSkip: s.pick.map((p) => p.seen),
  });
}

function step(s, inputs, frame) {
  if (s.left >= 0) return []; // decided: nothing moves
  const evs = [];
  const ev = (t, data) => evs.push({ t, ...data });
  const v = [inputs[0] | 0, inputs[1] | 0];
  if (!(s.sim && s.sim.match.over)) {
    for (const i of [0, 1]) {
      const l = s.leave[i], leaving = LEAVE.includes(v[i]);
      l.n = !leaving ? 0 : v[i] === l.last ? 1 : l.n + 1;
      l.last = leaving ? v[i] : 0;
    }
    const gone = s.leave.map((l) => l.n >= LEAVE_FRAMES);
    if (gone[0] || gone[1]) {
      s.left = gone[0] && gone[1] ? 2 : gone[0] ? 0 : 1;
      ev('left', { side: s.left });
    }
  }
  if (s.left < 0) {
    if (s.phase === 'pick') picking(s, v, ev);
    else if (s.phase === 'load') loading(s, v, ev);
    else {
      s.t++;
      simStep(s.sim, unpackButtons(v[0]), unpackButtons(v[1]));
      evs.push(...s.sim.ev);
      s.sim.ev = [];
      for (const i of [0, 1]) if (s.sim.f[i].hp < s.sim.f[i].maxHp) s.hurt[i] = true;
    }
  }
  for (const e of evs) e.f = frame;
  return evs;
}

function picking(s, v, ev) {
  s.t++;
  const limit = PICK_SECONDS * FPS;
  for (const side of [0, 1]) {
    const p = s.pick[side], was = p.locked, n = unpackPick(v[side]);
    if (v[side] === AWAY) p.away = true;
    else if (v[side] === BACK || n) p.away = false;
    if (n && !p.auto) Object.assign(p, n, { sent: true });
    if (!p.away && p.t < limit) p.t++; // a hidden player's time waits
    if (p.t >= limit && !p.locked) { p.locked = true; p.auto = true; }
    if (p.locked !== was) ev(p.locked ? 'lock' : 'unlock', { side, auto: p.auto });
  }
  // A hidden player's lock doesn't count until they're back.
  if (s.pick.every((p) => p.locked && !p.away)) {
    showdown(s);
    s.phase = 'load'; s.t = 0;
    ev('phase', { phase: 'load' });
  }
}

function loading(s, v, ev) {
  for (const side of [0, 1]) {
    const p = s.pick[side];
    if (v[side] === AWAY) p.away = true;
    else if (v[side] === BACK || v[side] === LOADED) p.away = false;
    if (v[side] === LOADED && !s.loaded[side]) { s.loaded[side] = true; ev('loaded', { side }); }
  }
  if (s.pick.some((p) => p.away)) return; // the start waits for a hidden player
  s.t++;
  if ((s.loaded[0] && s.loaded[1]) || s.t >= LOAD_SECONDS * FPS) {
    startFight(s);
    ev('phase', { phase: 'fight' });
  }
}

function winner(s) {
  if (s.left >= 0) return s.left === 2 ? 'draw' : 1 - s.left;
  if (!s.sim || !s.sim.match.over) return null;
  return s.sim.match.winner === null ? 'draw' : s.sim.match.winner;
}

// ───────────────────────────── for the screens ─────────────────────────────

// What the screens need to know, read from np.state and np.you. Null before 'start'.
export function readMatch(s, you = 0) {
  if (!s) return null;
  const limit = s.phase === 'pick' ? PICK_SECONDS : LOAD_SECONDS;
  const player = (i) => {
    const p = s.pick[i], used = s.phase === 'pick' ? p.t : s.t;
    const secondsLeft = s.phase === 'fight' ? null : Math.ceil((limit * FPS - used) / FPS);
    return {
      side: i, god: GODS[p.god], color: p.color, chosen: p.sent, locked: p.locked, auto: p.auto, away: p.away, loaded: s.loaded[i],
      secondsLeft, countdown: s.phase === 'pick' && !p.locked && secondsLeft <= PICK_WARNING ? secondsLeft : null,
    };
  };
  const w = winner(s);
  return {
    phase: s.phase, stage: s.stage, fighters: s.fighters, sim: s.sim,
    you: player(you), friend: player(1 - you),
    left: s.left < 0 ? null : s.left === 2 ? 'both' : s.left === you ? 'you' : 'friend',
    winner: w,
    flawless: (w === 0 || w === 1) && s.left < 0 && !s.hurt[w],
  };
}

// On np's 'end', first: brings np.state up to the frame the server decided. np
// stops ticking at once, so the last presses to arrive (the friend leaving, a
// late hit) may not have been played yet. Then np.takeEvents() has the last ones.
export function settle(np, end = {}) {
  if (!np.state) return;
  if (np.rollbackFrom < np.frame) {
    const to = np.frame, from = np.snaps.get(np.rollbackFrom);
    if (from) {
      np.frame = np.rollbackFrom;
      np.state = structuredClone(from);
      while (np.frame < to) np.advance();
    }
  }
  np.rollbackFrom = Infinity;
  const upTo = Math.min(np.confirmed(), Number.isInteger(end.frame) ? end.frame : Infinity);
  while (np.frame < upTo) np.advance();
}

export default {
  init, step, winner,
  checkPick: (pick) => pick === null || pick === 'a' || pick === 'b',
  testPicks: ['a', 'b'],
};
