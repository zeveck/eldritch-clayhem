// rules/sim.js: the deterministic fight simulation.
//   createMatch(opts) → state      step(state, in1, in2) → state (mutated)
//   pose(fighter) / poseIndex(fighter)   boxesFor(fighter)   hash(state)
// `step` is a pure function of the state and the two device bitmasks for that
// frame (CPU sides ignore theirs: ai.js writes them from the observation
// ring). State is plain JSON: integers in 1/256 px, everything counted in
// frames, a seeded RNG. No DOM, no clocks, no Math.random, no trig.

import * as C from './consts.js';
import { FP, B } from './consts.js';
import { getSet } from './roster.js';
import * as I from './inputs.js';
import { mix } from './rng.js';
import { createAI, think, observe } from './ai.js';

const { abs, max, min, trunc, sign } = Math;
const NEUTRAL = ['idle', 'walk', 'crouch', 'guard'];
const BLOCKABLE = ['idle', 'walk', 'crouch', 'guard', 'blockstun'];
const NO_THROW = ['hitstun', 'blockstun', 'juggle', 'knockdown', 'getup', 'thrown', 'throwing', 'ko', 'win', 'intro'];
const NO_SNAP = ['hitstun', 'blockstun', 'juggle', 'knockdown', 'getup', 'thrown', 'throwing', 'ko', 'win', 'snap', 'intro'];
const STUNNED = ['hitstun', 'blockstun', 'juggle', 'knockdown', 'getup', 'thrown'];

// ───────────────────────────── setup ─────────────────────────────

function newFighter(side, god, maxHp, dread) {
  return {
    side, god, x: (side ? 180 : -180) * FP, px: 0, y: 0, vx: 0, vy: 0, air: false, facing: side ? -1 : 1,
    hp: maxHp, maxHp, dread: dread | 0,
    act: 'idle', at: 0, loop: 0, walk: 0,
    mv: null, stun: 0, stun0: 1, hitstop: 0, inv: 0, jinv: false, push: 0, pushBy: -1,
    airUsed: false, jumpDir: 0, landLag: C.LAND_FRAMES, blockLow: false, crouchHit: false,
    combo: 0, comboDmg: 0, juggle: 0, grab: null, mad: null,
    armor: 0, hover: 0, hovered: false,
    // Mi-Go: one air dash per jump; slow: frames left in a slowing field (Spore Cloud, Mist of Hali).
    airDashed: false, slow: 0,
    // Yog's Key: the last 60 frames of this fighter's position, a ring [x0, y0, x1, y1, …].
    // histI is the next slot to write (so it also holds the oldest entry).
    hist: new Array(C.HIST_FRAMES * 2).fill(0).map((_, i) => (i & 1 ? 0 : (side ? 180 : -180) * FP)), histI: 0,
    inp: I.newInput(),
  };
}

// opts: { p1, p2, seed, hp: [a, b], dread: [a, b], rounds (1/3/5), timer (60/99/0 = ∞),
//         mode ('versus'|'cpu'|'story'|'ladder'|'training'), humanSide, ai: [null|{level}, …],
//         horrorSkip: [bool, bool], skipIntro }
export function createMatch(o = {}) {
  const gods = [o.p1 || 'capsule', o.p2 || 'capsule'];
  const seed = (o.seed ?? 1) >>> 0;
  const hp = gods.map((g, i) => (o.hp && o.hp[i]) || getSet(g).hp);
  const s = {
    v: 1, frame: 0, seed, rng: mix(seed),
    cfg: {
      gods, rounds: o.rounds ?? 3, timer: o.timer ?? 99, mode: o.mode || 'versus',
      humanSide: o.humanSide ?? 0, horrorSkip: o.horrorSkip || [false, false], maxHp: hp,
    },
    round: { n: 1, wins: [0, 0], played: 0, phase: 'intro', t: 0, timer: 0, sudden: false, koWinner: null, results: [], horrorKO: false },
    match: { over: false, winner: null, draw: false },
    freeze: { t: 0, who: -1, kind: '' },
    horror: null, cine: null,
    cam: { x: 0, zoom: C.ZOOM_MAX },
    f: [newFighter(0, gods[0], hp[0], o.dread?.[0]), newFighter(1, gods[1], hp[1], o.dread?.[1])],
    ents: [], nextId: 1, ev: [],
    ai: [null, null], obs: [],
  };
  const ai = o.ai || [];
  for (const side of [0, 1]) if (ai[side]) s.ai[side] = createAI(ai[side].level ?? 4, mix(seed + 101 * (side + 1)), side, ai[side]);
  startRound(s);
  if (o.skipIntro) skipIntro(s);
  return s;
}

function startRound(s) {
  const r = s.round;
  r.phase = 'intro'; r.t = 0; r.koWinner = null; r.horrorKO = false;
  r.timer = s.cfg.timer ? (r.sudden ? C.SUDDEN_DEATH_SECONDS : s.cfg.timer) * C.FPS : -1;
  s.ents = []; s.horror = null; s.cine = null; s.freeze = { t: 0, who: -1, kind: '' };
  for (const f of s.f) {
    const keep = { dread: f.dread, inp: f.inp };
    Object.assign(f, newFighter(f.side, f.god, f.maxHp, keep.dread));
    f.inp = keep.inp;
    f.act = r.n === 1 ? 'intro' : 'idle';
  }
  s.cam = { x: 0, zoom: C.ZOOM_MAX };
  ev(s, 'announce', { line: r.sudden ? 'sudden-death' : `round-${min(r.n, 4)}` });
}

export function skipIntro(s) {
  if (s.round.phase === 'intro') s.round.t = C.ROUND_INTRO - 1;
}

const ev = (s, t, data = {}) => { s.ev.push({ t, ...data }); };
const sound = (s, name, side) => { if (name) ev(s, 'sound', { name, side }); };

// ───────────────────────────── helpers ─────────────────────────────

const setOf = (f) => getSet(f.god);
const moveOf = (f) => (f.mv ? setOf(f).moves[f.mv.id] : null);

export function phaseOf(m, t) {
  if (t < m.startup) return 'startup';
  if (t < m.startup + m.active) return 'active';
  return 'recovery';
}

function setAct(f, act) {
  if (f.act !== act) { f.act = act; f.at = 0; }
}

function toNeutral(f) {
  f.mv = null; f.grab = null; f.vx = 0; f.stun = 0; f.jinv = false;
  f.combo = 0; f.comboDmg = 0; f.juggle = 0; f.crouchHit = false;
  setAct(f, I.isDown(I.dirNow(f.inp)) ? 'crouch' : 'idle');
}

const stanceOf = (f) => {
  if (f.air) return 'air';
  if (f.act === 'crouch' || ((f.act === 'guard' || f.act === 'blockstun') && f.blockLow) || f.crouchHit) return 'crouch';
  if (f.act === 'move' && moveOf(f).input.stance === 'crouch') return 'crouch';
  if (f.act === 'knockdown' || f.act === 'getup') return 'crouch';
  return 'stand';
};

// A box [x, y, w, h] (px, facing right, y up negative) → world rect in FP.
function world(f, b) {
  const x0 = f.facing > 0 ? f.x + b[0] * FP : f.x - (b[0] + b[2]) * FP;
  return { x0, x1: x0 + b[2] * FP, y0: f.y - (b[1] + b[3]) * FP, y1: f.y - b[1] * FP };
}
const overlap = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
const pushRect = (f) => world(f, setOf(f).pushbox[stanceOf(f)]);
export function gap(a, b) {
  const ra = pushRect(a), rb = pushRect(b);
  return max(rb.x0 - ra.x1, ra.x0 - rb.x1);
}

// ───────────────────────────── pose and boxes ─────────────────────────────

function spread(m, t) {
  const ph = phaseOf(m, t);
  const len = m[ph], start = ph === 'startup' ? 0 : ph === 'active' ? m.startup : m.startup + m.active;
  const list = m.poses[ph];
  // A looping phase (Tekeli-li Rush) repeats its poses every `cycle[ph]` frames.
  const cyc = m.cycle && m.cycle[ph];
  const k = cyc ? trunc((((t - start) % cyc) * list.length) / cyc)
    : min(list.length - 1, trunc(((t - start) * list.length) / max(1, len)));
  return list[max(0, k)];
}

// The clip and frame a fighter shows this frame (used by the sim's boxes and
// by the renderer). variant names a code treatment (crouch block, reverse…).
export function pose(f) {
  const set = setOf(f);
  const n = (c) => set.clips[c] || 1;
  const twos = (c) => trunc(f.loop / 5) % n(c);
  switch (f.act) {
    case 'move': {
      const m = set.moves[f.mv.id];
      // Super freeze: the windup poses play over the freeze (Horror), then the startup ones.
      if (m.freezePoses && f.mv.t === 0 && (f.mv.fz || 0) < m.freeze) {
        const fp = m.freezePoses;
        return { clip: m.clip, frame: fp[min(fp.length - 1, trunc(((f.mv.fz || 0) * fp.length) / m.freeze))], variant: '' };
      }
      return { clip: m.clip, frame: spread(m, min(f.mv.t, m.total - 1)), variant: m.step ? 'step' : '' };
    }
    case 'throwing': {
      const m = set.moves[f.grab.move];
      const p = m.grab.poses;
      return { clip: m.clip, frame: p[min(p.length - 1, trunc((f.grab.t * p.length) / m.grab.frames))], variant: '' };
    }
    case 'walk': {
      const fr = trunc(f.walk / (set.stride * FP));
      return { clip: 'walk', frame: ((fr % 8) + 8) % n('walk'), variant: f.vx * f.facing < 0 ? 'back' : '' };
    }
    case 'crouch': return { clip: 'crouch', frame: min(n('crouch') - 1, 1 + (f.at >> 1)), variant: '' };
    case 'guard':
    case 'blockstun':
    case 'recover':
      if (f.blockLow && f.act !== 'recover') return { clip: 'crouch', frame: n('crouch') - 1, variant: 'crouchBlock' };
      return { clip: 'block', frame: min(n('block') - 1, f.act === 'guard' ? 2 : f.at), variant: '' };
    case 'jumpsquat': return { clip: 'jump', frame: 0, variant: '' };
    case 'jump': {
      const v = f.vy;
      const fr = v > 4 * FP ? 1 : v > FP ? 2 : v > -FP ? 3 : v > -6 * FP ? 4 : 5;
      // Wing hover (Cthulhu): the downstroke held, flapping 2–3 on twos past 12 frames.
      if (f.hover > 0) return { clip: 'jump', frame: (trunc(f.hover / 5) & 1) ? 2 : 3, variant: 'hover' };
      return { clip: 'jump', frame: fr, variant: '' };
    }
    case 'land': return { clip: 'jump', frame: min(7, 6 + (f.at >> 1)), variant: '' };
    // Air dash: the dash clip's skim frames 2–3 held, alternating on twos.
    case 'airdash': case 'airbackdash': return { clip: 'dash', frame: 2 + (trunc(f.at / 5) & 1), variant: f.act === 'airbackdash' ? 'back' : 'air' };
    case 'dash': return { clip: 'dash', frame: min(n('dash') - 1, trunc((f.at * n('dash')) / set.dash.frames)), variant: '' };
    case 'backdash': return { clip: 'dash', frame: max(0, n('dash') - 1 - trunc((f.at * n('dash')) / set.backdash.frames)), variant: 'back' };
    case 'hitstun': return { clip: 'hit', frame: min(n('hit') - 1, trunc((f.at * n('hit')) / max(1, f.stun0))), variant: f.crouchHit ? 'crouch' : '' };
    case 'juggle': return { clip: 'knockdown', frame: f.vy > 0 ? min(2, f.at >> 2) : min(5, 3 + (f.at >> 3)), variant: 'air' };
    case 'thrown': return { clip: 'knockdown', frame: 1, variant: 'thrown' };
    case 'knockdown': return { clip: 'knockdown', frame: min(9, 6 + (f.at >> 3)), variant: '' };
    case 'getup': return { clip: 'knockdown', frame: max(6, 9 - trunc((f.at * 4) / C.GETUP)), variant: 'getup' };
    case 'snap': return { clip: 'hit', frame: 0, variant: 'snap' };
    case 'ko': return { clip: f.air ? 'knockdown' : 'hit', frame: f.air ? 2 : n('hit') - 1, variant: 'ko' };
    case 'win': return { clip: 'victory', frame: twos('victory'), variant: '' };
    case 'intro': return { clip: 'intro', frame: min(n('intro') - 1, trunc(f.at / 5)), variant: '' };
    default: return { clip: 'idle', frame: trunc((f.loop * 8) / 60) % n('idle'), variant: '' }; // idle at 8 fps
  }
}
export const poseIndex = (f) => pose(f).frame;

// Hurt and hit boxes (px, facing right) for the fighter's current pose:
// generated boxes, then the god's hand overrides, then the move's own.
export function boxesFor(f) {
  const set = setOf(f);
  const p = pose(f);
  const clip = set.boxes.clips[p.clip];
  const fr = clip ? clip.frames[min(p.frame, clip.frames.length - 1)] : { hurt: [], hit: [] };
  let hurt = fr.hurt, hit = fr.hit;
  const go = set.boxOverrides[p.clip]?.[p.frame];
  if (go) { hurt = go.hurt || hurt; hit = go.hit || hit; }
  if (f.act === 'move') {
    const mo = set.moves[f.mv.id].boxes?.[p.frame];
    if (mo) { hurt = mo.hurt || hurt; hit = mo.hit || hit; }
    if (phaseOf(set.moves[f.mv.id], f.mv.t) !== 'active') hit = [];
  } else hit = [];
  return { hurt, hit, tip: fr.tip, pose: p };
}

// ───────────────────────────── the frame ─────────────────────────────

export function step(s, in0 = 0, in1 = 0) {
  // The match's own creation events ("Round 1") are kept for its first frame.
  if (s.frame > 0) s.ev = [];
  s.frame++;
  const r = s.round;
  let ins = [in0 | 0, in1 | 0];
  for (const side of [0, 1]) if (s.ai[side]) ins[side] = think(s, side);

  if (s.match.over) {
    for (const f of s.f) { f.loop++; f.at++; }
    remember(s);
    return s;
  }
  if (s.horror) { stepHorror(s, ins); remember(s); return s; }
  if (s.cine) {
    s.cine.t++;
    if (s.cine.t >= s.cine.len) s.cine = null;
    for (const side of [0, 1]) I.feed(s.f[side].inp, ins[side], angle(s.f[side]), s.f[side].facing, true);
    remember(s);
    return s;
  }
  const live = r.phase === 'fight';
  if (!live) ins = [0, 0];
  for (const f of s.f) I.feed(f.inp, ins[f.side], angle(f), f.facing, f.hitstop > 0 || s.freeze.t > 0);
  if (s.freeze.t > 0) {
    s.freeze.t--;
    const fw = s.f[s.freeze.who];
    if (fw && fw.mv) fw.mv.fz = (fw.mv.fz || 0) + 1;
    remember(s);
    return s;
  }

  // Round phases that run alongside the fighters.
  r.t++;
  if (r.phase === 'intro' && r.t >= C.ROUND_INTRO) {
    r.phase = 'fight'; r.t = 0;
    for (const f of s.f) if (f.act === 'intro') { f.act = 'idle'; f.at = 0; }
    ev(s, 'announce', { line: 'fight' });
  }
  const slow = r.phase === 'ko' && r.t < 60 && (r.t & 1);

  if (!slow) {
    for (const f of s.f) f.px = f.x;
    for (const f of s.f) {
      if (f.hitstop > 0) { f.hitstop--; continue; }
      // Slowed (a field): the fighter sits out every third frame, so everything it does runs at 2/3.
      if (f.slow > 0) { f.slow--; if (s.frame % 3 === 0) continue; }
      updateFighter(s, f, s.f[1 - f.side], live);
    }
    updateEnts(s);
    fields(s);
    winds(s);
    bodies(s);
    if (live) {
      hits(s);
      throws(s);
    }
    for (const f of s.f) record(s, f);
    for (const f of s.f) tickMadness(s, f);
  }
  roundTick(s);
  camera(s);
  remember(s);
  return s;
}

// The CPU's memory (state.obs, three quarters of the state's size) is kept only
// while a side has a CPU: two people's matches, online above all, stay small. A
// CPU switched on mid-match (Training) starts with an empty memory, never an old one.
function remember(s) {
  if (s.ai[0] || s.ai[1]) observe(s);
  else if (s.obs.length) s.obs = [];
}

const angle = (f) => (f.mad ? f.mad.angle : 0);

// ───────────────────────────── fighters ─────────────────────────────

function updateFighter(s, f, o, live) {
  const set = setOf(f);
  f.at++; f.loop++;
  if (f.inv > 0) f.inv--;
  if (f.armor > 0) f.armor--;

  // Snap Out: its own key, while maddened, not stunned or thrown.
  if (live && f.mad && I.buffered(f.inp, 'SNAP', C.BUFFER) && !NO_SNAP.includes(f.act)) {
    I.consume(f.inp, 'SNAP');
    f.hp = max(1, f.hp - trunc(f.maxHp / 5));
    f.mad = null; f.mv = null; f.vx = 0;
    setAct(f, 'snap');
    sound(s, 'snap-out', f.side); ev(s, 'fx', { kind: 'snap', side: f.side });
    ev(s, 'announce', { line: 'snapped-out' });
  }

  switch (f.act) {
    case 'intro': break;
    case 'idle': case 'walk': case 'crouch': case 'guard':
      neutral(s, f, o, live);
      break;
    case 'jumpsquat':
      if (f.at >= set.jump.squat) {
        f.air = true; f.airUsed = false; f.airDashed = false;
        f.vy = set.jump.vy; f.hovered = false; f.hover = 0;
        f.vx = f.jumpDir > 0 ? set.jump.vxF * f.facing : f.jumpDir < 0 ? -set.jump.vxB * f.facing : 0;
        setAct(f, 'jump');
        sound(s, 'jump', f.side);
      }
      break;
    case 'jump':
      if (live && !f.airUsed) {
        const req = readAttack(s, f, 'air');
        if (req) { startMove(s, f, req); break; }
      }
      // Air dash (Mi-Go): a double tap in the air, once per jump, a flat skim.
      if (live && set.airDash && !f.airDashed && f.inp.dashReq) {
        f.airDashed = true;
        f.mv = null;
        const d = set.airDash, dir = f.inp.dashReq;
        setAct(f, dir > 0 ? 'airdash' : 'airbackdash');
        f.vx = trunc(d.dist / d.frames) * f.facing * dir; f.vy = 0;
        sound(s, 'dash', f.side);
      }
      break;
    case 'airdash': case 'airbackdash': {
      const d = set.airDash;
      if (live && f.at > d.attackAfter && !f.airUsed && f.act === 'airdash') {
        const req = readAttack(s, f, 'air');
        if (req) { startMove(s, f, req); break; }
      }
      if (f.at >= d.frames) { f.vx = trunc(f.vx / 2); setAct(f, 'jump'); }
      break;
    }
    case 'land':
      if (f.at >= f.landLag) toNeutral(f);
      break;
    case 'dash': case 'backdash': {
      const d = f.act === 'dash' ? set.dash : set.backdash;
      const n = d.frames, t = f.at - 1;
      f.vx = t < n ? trunc((2 * d.dist * (n - t)) / (n * (n + 1))) * f.facing * (f.act === 'dash' ? 1 : -1) : 0;
      if (d.inv && t >= d.inv[0] && t <= d.inv[1]) f.inv = max(f.inv, 1);
      if (f.at >= n) toNeutral(f);
      break;
    }
    case 'move': runMove(s, f, o, live); break;
    case 'hitstun': case 'blockstun':
      f.stun--;
      if (f.stun <= 0) {
        if (f.act === 'blockstun') { const low = f.blockLow; toNeutral(f); f.blockLow = low; }
        else toNeutral(f);
      }
      break;
    case 'knockdown':
      if (f.at >= C.KD_LIE) setAct(f, 'getup');
      break;
    case 'getup':
      if (f.at >= C.GETUP) toNeutral(f);
      break;
    case 'snap':
      if (f.at >= C.SNAP_FRAMES) toNeutral(f);
      break;
    case 'recover':
      if (f.at >= 16) toNeutral(f);
      break;
    case 'throwing': runThrow(s, f, o); break;
    case 'thrown': runThrown(s, f, o); break;
    default: break; // juggle, ko, win: physics only
  }
  physics(s, f, o);
}

function threatened(s, f, o) {
  const dx = abs(o.x - f.x);
  if (o.act === 'move' && phaseOf(moveOf(o), o.mv.t) !== 'recovery' && dx < 460 * FP && !moveOf(o).grab) return true;
  for (const e of s.ents) {
    if (e.owner === f.side) continue;
    const ed = f.x - e.x;
    if (abs(ed) < 420 * FP && sign(e.vx) === sign(ed)) return true;
  }
  return false;
}

function neutral(s, f, o, live) {
  const set = setOf(f);
  const d = I.dirNow(f.inp);
  f.vx = 0;
  if (!live) { if (f.act !== 'idle') setAct(f, 'idle'); return; }
  const req = readAttack(s, f, 'ground');
  if (req) { startMove(s, f, req); return; }
  if (f.inp.dashReq) {
    setAct(f, f.inp.dashReq > 0 ? 'dash' : 'backdash');
    sound(s, 'dash', f.side);
    ev(s, 'fx', { kind: 'dust', x: f.x, side: f.side });
    return;
  }
  if (I.isUp(d)) {
    f.jumpDir = d === 9 ? 1 : d === 7 ? -1 : 0;
    setAct(f, 'jumpsquat');
    return;
  }
  const back = I.isBack(d);
  if (I.isDown(d)) {
    f.blockLow = true;
    setAct(f, back && threatened(s, f, o) ? 'guard' : 'crouch');
    return;
  }
  f.blockLow = false;
  if (d === 6) {
    setAct(f, 'walk');
    f.vx = set.walkF * f.facing;
    f.walk += set.walkF;
    f.dread = min(C.DREAD_MAX, f.dread + 1);
  } else if (d === 4) {
    if (threatened(s, f, o)) setAct(f, 'guard');
    else { setAct(f, 'walk'); f.vx = -set.walkB * f.facing; f.walk -= set.walkB; }
  } else setAct(f, 'idle');
}

// Read the buffered presses into a move request (or null).
// ctx: 'ground' (free on the ground), 'air', or 'cancel' (from the current move).
function readAttack(s, f, ctx) {
  const set = setOf(f), inp = f.inp;
  const A = (n) => I.age(inp, n), ok = (n) => A(n) < C.BUFFER;
  const both = (a, b) => ok(a) && ok(b) && I.together(I.downAt(inp, a), I.downAt(inp, b));
  const cur = ctx === 'cancel' ? moveOf(f) : null;
  const contact = cur ? f.mv.contact : 0;
  const canSpecial = ctx === 'ground' || (ctx === 'air' && set.specials.some((x) => x.air)) || (cur && cur.cancel.special && contact > 0);
  const canMad = ctx === 'ground' || (cur && cur.cancel.madness && contact === 2);
  const canHorror = ctx === 'ground' || (cur && cur.cancel.horror && contact === 2);
  const d = I.dirNow(inp);
  const stance = ctx === 'air' ? 'air' : I.isDown(d) ? 'crouch' : 'stand';

  // Madness / Horror: the Madness key, or H+E pressed within 2 frames.
  const he = both('H', 'E');
  if (ctx !== 'air' && (ok('MAD') || he)) {
    const used = ok('MAD') ? ['MAD'] : ['H', 'E'];
    const pa = ok('MAD') ? A('MAD') : max(A('H'), A('E'));
    const qcf = I.motion(inp, 'qcf', pa) || I.motion(inp, 'qcf', min(A('H'), A('E'), A('MAD')));
    if (canHorror && qcf && f.dread >= C.DREAD_HORROR && set.moves.horror) return { id: 'horror', used };
    if (canMad && f.dread >= C.DREAD_MAD && set.moves.madness) return { id: 'madness', used };
    // Chord fallback: under 50 Dread, H+E (or the Madness key) is an Eldritch normal.
    if (ctx === 'ground') {
      const id = set.normals[stance].E;
      if (id) return { id, used: ok('MAD') ? ['MAD'] : ['H', 'E'], btn: 'E' };
    }
    if (ok('MAD') && !he) I.consume(inp, 'MAD');
  }
  // Throw: the Throw key, or L+M within 2 frames (never from a chain).
  const lm = both('L', 'M');
  if (ctx === 'ground' && (ok('THROW') || lm) && set.moves.throw) {
    return { id: 'throw', used: ok('THROW') ? ['THROW'] : ['L', 'M'], back: I.isBack(d) };
  }
  if (ok('THROW') && ctx !== 'ground') I.consume(inp, 'THROW');

  const btns = ['L', 'M', 'H', 'E'].filter(ok).sort((a, b) => A(a) - A(b) || 'LMHE'.indexOf(b) - 'LMHE'.indexOf(a));
  // Specials: newest press first; →↓↘ beats ↓↘→ beats ↓↙←.
  if (canSpecial) {
    for (const b of btns) {
      for (const mo of I.MOTION_ORDER) {
        const sp = set.specials.find((x) => x.motion === mo && x.btn === b && x.air === (ctx === 'air'));
        if (sp && I.motion(inp, mo, A(b))) return { id: sp.id, used: [b], btn: b };
      }
    }
  }
  // Normals (and chains: only to a stronger normal, on hit or block).
  for (const b of btns) {
    const id = set.normals[stance][b];
    if (!id) continue;
    if (cur) {
      if (!(cur.kind === 'normal' && cur.cancel.chain && contact > 0 && set.moves[id].rank > cur.rank)) continue;
      if (set.moves[id].input.stance === 'air') continue;
    }
    return { id, used: [b], btn: b };
  }
  return null;
}

function startMove(s, f, req) {
  const set = setOf(f);
  const m = set.moves[req.id];
  const pa = req.btn ? I.age(f.inp, req.btn) : 0, pd = req.btn ? I.downAt(f.inp, req.btn) : 0;
  for (const u of req.used) I.consume(f.inp, u);
  const wasAir = f.air;
  f.mv = { id: req.id, t: 0, contact: 0, hits: 0, lastHit: -99, btn: req.btn || null, pa, pd, back: !!req.back, grabbed: false, conv: false };
  setAct(f, 'move');
  f.at = 0;
  if (wasAir) f.airUsed = true;
  else { f.vx = 0; f.blockLow = m.input.stance === 'crouch'; }
  if (m.cost) f.dread = max(0, f.dread - m.cost * 100);
  if (m.freeze) {
    s.freeze = { t: m.freeze, who: f.side, kind: m.kind };
    ev(s, 'freeze', { kind: m.kind, side: f.side, frames: m.freeze });
    ev(s, 'announce', { line: m.kind === 'horror' ? 'horror' : 'madness' });
  }
  if (m.sound?.start) sound(s, m.sound.start, f.side);
  applyMoveFrame(s, f, m);
}

// Things keyed to a move frame: velocity keys and spawns.
function applyMoveFrame(s, f, m) {
  const t = f.mv.t;
  if (m.motion) for (const k of m.motion) if (k.at === t) {
    f.vx = k.vx * f.facing;
    if (k.vy) { f.vy = k.vy; f.air = true; f.airUsed = true; }
  }
  if (m.spawn) {
    if (Array.isArray(m.spawn)) { for (const sp of m.spawn) if (sp.at === t) spawn(s, f, sp); }
    else if (m.spawn.at === t) spawn(s, f, m.spawn);
  }
  if (m.teleport) gate(s, f, m.teleport, t);
  if (m.armor && m.armor.at === t) { f.armor = m.armor.frames; ev(s, 'fx', { kind: 'armor', side: f.side }); }
}

// The Gate: the first portal opens under the anchor (t = open); the exit is chosen then
// (behind the foe; holding back: in front of the foe, at range), and the god moves
// there at t = at (between clip frames 5 and 6), turned to face the foe.
function gate(s, f, tp, t) {
  const o = s.f[1 - f.side];
  if (t === tp.open) {
    // A fixed `mode` (Black Pharaoh's Step: L behind, M in front, H above) ignores the held direction.
    const back = tp.mode ? tp.mode === 'front' : I.isBack(I.dirNow(f.inp));
    const dir = sign(o.x - f.x) || f.facing;
    const half = trunc((frontPx(f) + frontPx(o)) * FP);
    if (tp.mode === 'above') {
      f.mv.gate = { from: f.x, to: clampWall(f, o.x - dir * tp.behind), above: tp.above };
      if (!tp.quiet) ev(s, 'fx', { kind: 'portal', side: f.side, x: f.x });
      return gate(s, f, { ...tp, open: -1 }, t);
    }
    let to = back ? o.x - dir * (half + tp.front) : o.x + dir * (half + tp.behind);
    to = clampWall(f, to);
    // Cornered foe: no room behind, so come out in front of it instead.
    if (!back && sign(to - o.x) !== dir) to = clampWall(f, o.x - dir * (half + tp.behind));
    f.mv.gate = { from: f.x, to };
    if (!tp.quiet) ev(s, 'fx', { kind: 'portal', side: f.side, x: f.x });
  }
  if (t === tp.at && f.mv.gate) {
    const from = f.x;
    f.x = f.mv.gate.to; f.px = f.x;
    f.facing = o.x > f.x ? 1 : o.x < f.x ? -1 : f.facing;
    // Above the foe: in the air, falling (the move ends into a jump; landing ends it early).
    if (f.mv.gate.above) { f.y = f.mv.gate.above; f.vy = 0; f.vx = 0; f.air = true; f.airUsed = true; }
    if (tp.quiet) ev(s, 'fx', { kind: 'step', side: f.side, from, x: f.x, y: f.y });
    else ev(s, 'fx', { kind: 'portal-exit', side: f.side, x: f.x });
  }
}

function runMove(s, f, o, live) {
  const set = setOf(f);
  let m = set.moves[f.mv.id];
  f.mv.t++;
  const ph = phaseOf(m, f.mv.t);

  // A late chord converts a move still in startup (rule 6).
  if (live && ph === 'startup' && !f.mv.conv && f.mv.btn && !f.air) {
    const partner = { L: 'M', M: 'L', H: 'E', E: 'H' }[f.mv.btn];
    const pAge = I.age(f.inp, partner);
    if (pAge < C.BUFFER && I.together(I.downAt(f.inp, partner), f.mv.pd)) {
      let id = null;
      if (partner === 'M' || partner === 'L') id = set.moves.throw ? 'throw' : null;
      else {
        const qcf = I.motion(f.inp, 'qcf', f.mv.pa + f.mv.t);
        if (qcf && f.dread >= C.DREAD_HORROR && set.moves.horror) id = 'horror';
        else if (f.dread >= C.DREAD_MAD && set.moves.madness) id = 'madness';
        else if (m.kind === 'normal' && m.input.btn !== 'E') id = set.normals[m.input.stance].E || null;
      }
      if (id) {
        const back = I.isBack(I.dirNow(f.inp));
        I.consume(f.inp, partner);
        f.mv.btn = null;
        startMove(s, f, { id, used: [], back });
        f.mv.conv = true;
        return;
      }
    }
  }
  applyMoveFrame(s, f, m);

  // Cancels: chains, specials, Madness, Horror (contact made, active or recovery).
  if (live && ph !== 'startup' && f.mv.contact > 0 && !f.air) {
    const req = readAttack(s, f, 'cancel');
    if (req) { startMove(s, f, req); ev(s, 'cancel', { side: f.side }); return; }
  }
  if (f.mv.t >= m.total) {
    if (f.air && m.holdToLand) { f.mv.t = m.total - 1; return; } // hold the last pose until landing
    if (f.air) { setAct(f, 'jump'); f.airUsed = true; f.mv = null; }
    else toNeutral(f);
  }
}

function physics(s, f, o) {
  if (f.act === 'thrown') return;
  // Wing hover: holding up at the jump's peak hangs there (once per jump).
  const hv = setOf(f).jump.hover;
  if (hv && f.air && f.act === 'jump' && !f.hovered && f.vy <= 0 && I.isUp(I.dirNow(f.inp))) { f.hovered = true; f.hover = hv; }
  if (f.hover > 0) {
    if (f.act !== 'jump' && f.act !== 'move') f.hover = 0;
    else { f.hover--; f.vy = 0; f.x += f.vx; return; }
  }
  if (f.act === 'airdash' || f.act === 'airbackdash') { f.x += f.vx; return; } // no gravity while skimming
  if (f.air) {
    let g = C.GRAVITY;
    if (f.act === 'juggle') g = trunc((g * (100 + 25 * f.juggle)) / 100);
    f.vy -= g;
    f.x += f.vx;
    f.y += f.vy;
    if (f.y <= 0) { f.y = 0; f.vy = 0; f.air = false; landed(s, f); }
  } else {
    f.x += f.vx;
  }
  // Pushback, spread over a few frames; at the wall it moves the attacker instead.
  if (f.push) {
    const stepP = sign(f.push) * min(abs(f.push), max(FP, trunc(abs(f.push) / 3)));
    f.push -= stepP;
    const before = f.x;
    f.x = clampWall(f, f.x + stepP);
    const lost = before + stepP - f.x;
    if (lost && f.pushBy >= 0) {
      const a = s.f[f.pushBy];
      if (!a.air) a.x = clampWall(a, a.x - lost);
    }
    if (!f.push) f.pushBy = -1;
  }
}

function landed(s, f) {
  sound(s, 'land', f.side);
  ev(s, 'fx', { kind: 'dust', x: f.x, side: f.side });
  if (f.act === 'juggle') {
    f.vx = 0; f.jinv = false; setAct(f, 'knockdown');
    sound(s, 'knockdown', f.side);
  } else if (f.act === 'ko') {
    f.vx = 0;
  } else if (f.act === 'move' || f.act === 'jump' || f.act === 'airdash' || f.act === 'airbackdash') {
    const m = moveOf(f);
    f.landLag = m && m.kind === 'special' ? 10 : C.LAND_FRAMES;
    f.mv = null; f.vx = 0;
    setAct(f, 'land');
  } else if (f.act === 'snap') {
    f.vx = 0;
  } else {
    f.vx = 0;
  }
}

const clampWall = (f, x) => {
  const set = setOf(f), pb = set.pushbox.stand;
  if (set.asymPush) {
    // An asymmetric body (Shub-Niggurath: the rump runs further back than the face runs forward).
    const fr = (pb[0] + pb[2]) * FP, bk = -pb[0] * FP;
    const lo = f.facing > 0 ? bk : fr, hi = f.facing > 0 ? fr : bk;
    return max(-C.WALL + lo, min(C.WALL - hi, x));
  }
  const hw = trunc((pb[2] * FP) / 2);
  return max(-C.WALL + hw, min(C.WALL - hw, x));
};
// How far a body reaches in front of its anchor (px; half the width for a symmetric pushbox).
const frontPx = (f) => { const set = setOf(f), pb = set.pushbox.stand; return set.asymPush ? pb[0] + pb[2] : pb[2] / 2; };

// ───────────────────────────── entities ─────────────────────────────

function spawn(s, f, sp) {
  const data = setOf(f).ents[sp.ent];
  // A `single` entity (the Yellow Sign) replaces its owner's earlier one.
  if (data.single) for (const e of s.ents) if (e.owner === f.side && e.kind === sp.ent) e.gone = true;
  // Placed under the foe (Root of the Wood): at the foe's x, clamped to [min, max] ahead.
  let x = f.x + sp.x * f.facing;
  if (sp.atFoe) {
    const ahead = (s.f[1 - f.side].x - f.x) * f.facing;
    x = f.x + max(sp.atFoe[0], min(sp.atFoe[1], ahead)) * f.facing;
  }
  s.ents.push({
    id: s.nextId++, owner: f.side, god: f.god, kind: sp.ent,
    x, y: sp.y, vx: sp.vx * f.facing, vy: sp.vy || 0,
    facing: f.facing, t: 0, life: data.life, hits: data.hits, gone: false,
  });
  ev(s, 'fx', { kind: 'spawn', ent: sp.ent, side: f.side });
}

function updateEnts(s) {
  for (const e of s.ents) {
    const data = getSet(e.god).ents[e.kind];
    e.t++;
    e.x += e.vx;
    if (data.gravity) e.vy -= data.gravity;
    e.y += e.vy;
    if (e.y < 0) {
      e.y = 0;
      // Bouncers (Brain Cylinder, goat kids): `bounces` floor bounces, then the next landing ends it.
      if (data.bounces !== undefined && e.vy < 0) { e.b = (e.b || 0) + 1; if (e.b > data.bounces) e.gone = true; }
      e.vy = data.bounce ? -trunc((e.vy * data.bounce) / 100) : 0;
    }
    if (e.t >= e.life || abs(e.x) > (C.WALL + 200 * FP)) e.gone = true;
  }
  s.ents = s.ents.filter((e) => !e.gone);
}

const entRect = (e) => {
  const b = getSet(e.god).ents[e.kind].box;
  const x0 = e.facing > 0 ? e.x + b[0] * FP : e.x - (b[0] + b[2]) * FP;
  return { x0, x1: x0 + b[2] * FP, y0: e.y - (b[1] + b[3]) * FP, y1: e.y - b[1] * FP };
};

// Fields (Spore Cloud, Mist of Hali): no hit; while the foe's body is inside, it is slowed.
function fields(s) {
  for (const e of s.ents) {
    const data = getSet(e.god).ents[e.kind];
    if (!data.field || e.t < (data.arm || 0)) continue;
    const D = s.f[1 - e.owner];
    if (['ko', 'win', 'intro', 'thrown'].includes(D.act)) continue;
    if (overlap(entRect(e), pushRect(D))) {
      if (!D.slow) ev(s, 'fx', { kind: 'slowed', side: D.side });
      D.slow = max(D.slow, data.field.slow);
    }
  }
}

// Fan Gust: a move's wind box pushes the foe (ground or air) on its active frames:
// no damage, no stun; it blows away the foe's projectiles it touches.
function winds(s) {
  for (const A of s.f) {
    if (A.act !== 'move' || A.hitstop > 0) continue;
    const m = moveOf(A);
    if (!m.wind || phaseOf(m, A.mv.t) !== 'active') continue;
    const box = world(A, m.wind.box);
    if (A.mv.t === m.startup) ev(s, 'fx', { kind: 'wind', side: A.side });
    const D = s.f[1 - A.side];
    if (!['thrown', 'throwing', 'ko', 'win', 'intro'].includes(D.act) && overlap(box, pushRect(D))) {
      D.x = clampWall(D, D.x + A.facing * m.wind.push);
      if (D.act === 'jump' || D.act === 'juggle') D.vx = 0;
    }
    for (const e of s.ents) {
      if (e.owner !== A.side && getSet(e.god).ents[e.kind].projectile && overlap(box, entRect(e))) {
        e.gone = true;
        ev(s, 'fx', { kind: 'clash', x: e.x, y: e.y });
      }
    }
  }
  s.ents = s.ents.filter((e) => !e.gone);
}

// The Key's position ring: where each fighter was, the last 60 frames.
function record(s, f) {
  f.hist[f.histI * 2] = f.x; f.hist[f.histI * 2 + 1] = f.y;
  f.histI = (f.histI + 1) % C.HIST_FRAMES;
}

// ───────────────────────────── bodies, walls, camera ─────────────────────────────

function bodies(s) {
  const [a, b] = s.f;
  if (a.act !== 'thrown' && b.act !== 'thrown') {
    const ra = pushRect(a), rb = pushRect(b);
    if (overlap(ra, rb)) {
      const ov = min(ra.x1, rb.x1) - max(ra.x0, rb.x0);
      const dir = a.x !== b.x ? sign(a.x - b.x) : -a.facing;
      const half = trunc(ov / 2);
      a.x += dir * half; b.x -= dir * (ov - half);
    }
  }
  for (const f of s.f) f.x = clampWall(f, f.x);
  if (a.act !== 'thrown' && b.act !== 'thrown') {
    const ra = pushRect(a), rb = pushRect(b);
    if (overlap(ra, rb)) {
      const ov = min(ra.x1, rb.x1) - max(ra.x0, rb.x0);
      const dir = a.x !== b.x ? sign(a.x - b.x) : -a.facing;
      // One is at a wall: move the other.
      const aWall = clampWall(a, a.x + dir * ov) === a.x;
      if (aWall) b.x = clampWall(b, b.x - dir * ov); else a.x = clampWall(a, a.x + dir * ov);
    }
  }
  // Maximum separation: whoever moved away is held back.
  const sep = abs(a.x - b.x);
  if (sep > C.MAX_SEP) {
    const ex = sep - C.MAX_SEP;
    const da = abs(a.x - a.px), db = abs(b.x - b.px);
    const mover = da >= db ? a : b, other = mover === a ? b : a;
    mover.x += sign(other.x - mover.x) * ex;
  }
  // Face the foe when free on the ground.
  for (const f of s.f) {
    const o = s.f[1 - f.side];
    if (!f.air && (NEUTRAL.includes(f.act) || f.act === 'land' || f.act === 'jumpsquat' || f.act === 'intro') && f.x !== o.x) {
      const nf = o.x > f.x ? 1 : -1;
      if (nf !== f.facing) { f.facing = nf; }
    }
  }
}

function camera(s) {
  const [a, b] = s.f;
  const sep = abs(a.x - b.x) / FP;
  const zoom = sep <= 600 ? C.ZOOM_MAX : sep >= 1200 ? C.ZOOM_MIN : C.ZOOM_MAX - trunc(((sep - 600) * (C.ZOOM_MAX - C.ZOOM_MIN)) / 600);
  const target = trunc((a.x + b.x) / 2);
  s.cam.zoom += trunc((zoom - s.cam.zoom) / 4) || sign(zoom - s.cam.zoom);
  s.cam.x += trunc((target - s.cam.x) / 4);
  const half = trunc((C.SCREEN_W / 2) * 1000 / s.cam.zoom) * FP;
  const lim = C.STAGE_HALF * FP - half;
  s.cam.x = max(-lim, min(lim, s.cam.x));
}

// ───────────────────────────── hits ─────────────────────────────

// A: the attacker (null for a projectile), for air-only invulnerability.
function invulnerable(f, A = null) {
  if (f.inv > 0 || f.jinv) return true;
  if (['knockdown', 'getup', 'thrown', 'throwing', 'ko', 'win', 'intro'].includes(f.act)) return true;
  if (f.act === 'move') {
    const m = moveOf(f);
    if (m.invuln && f.mv.t >= m.invuln[0] && f.mv.t <= m.invuln[1]) return true;
    if (m.invulnAir && A && A.air && f.mv.t >= m.invulnAir[0] && f.mv.t <= m.invulnAir[1]) return true;
  }
  return false;
}

function hits(s) {
  const found = [];
  for (const A of s.f) {
    const D = s.f[1 - A.side];
    if (A.act !== 'move' || A.hitstop > 0) continue;
    const m = moveOf(A);
    if (m.grab || phaseOf(m, A.mv.t) !== 'active') continue;
    if (A.mv.hits >= (m.hits || 1) || A.mv.t - A.mv.lastHit < (m.rehit || 6)) continue;
    if (invulnerable(D, A)) continue;
    const hb = boxesFor(A).hit.map((b) => world(A, b));
    const hu = boxesFor(D).hurt.map((b) => world(D, b));
    const at = firstOverlap(hb, hu);
    if (at) found.push({ A, D, data: m, ent: null, at, amv: A.mv });
  }
  // Projectile clashes, then projectile hits.
  for (const e of s.ents) for (const g of s.ents) {
    if (e.id < g.id && e.owner !== g.owner && !e.gone && !g.gone && getSet(e.god).ents[e.kind].projectile && getSet(g.god).ents[g.kind].projectile && overlap(entRect(e), entRect(g))) {
      e.gone = g.gone = true;
      ev(s, 'fx', { kind: 'clash', x: trunc((e.x + g.x) / 2), y: e.y });
      sound(s, 'projectile-hit');
    }
  }
  for (const e of s.ents) {
    if (e.gone || e.spent) continue;
    const ed = getSet(e.god).ents[e.kind];
    if (ed.field || e.t < (ed.arm || 0)) continue; // fields never hit; traps arm first
    const D = s.f[1 - e.owner];
    if (invulnerable(D)) continue;
    const hu = boxesFor(D).hurt.map((b) => world(D, b));
    const at = firstOverlap([entRect(e)], hu);
    if (at) found.push({ A: s.f[e.owner], D, data: getSet(e.god).ents[e.kind], ent: e, at });
  }
  s.ents = s.ents.filter((e) => !e.gone);
  const horrors = [];
  for (const h of found) applyHit(s, h, horrors);
  s.ents = s.ents.filter((e) => !e.gone);

  // Horror hits resolve together (a trade deals both; both lethal = double KO).
  if (horrors.length) {
    for (const h of horrors) {
      h.D.hp = max(0, h.D.hp - C.HORROR_DAMAGE);
      h.D.comboDmg += C.HORROR_DAMAGE;
    }
    const lethal = horrors.filter((h) => h.D.hp <= 0);
    if (lethal.length === 1) {
      const h = lethal[0];
      s.horror = { t: 0, len: C.HORROR_FINISH, caster: h.A.side, victim: h.D.side, god: h.A.god };
      s.round.phase = 'horror'; s.round.t = 0; s.round.koWinner = h.A.side;
      ev(s, 'horror', { lethal: true, caster: h.A.side });
      ev(s, 'announce', { line: 'horror' });
    } else if (!lethal.length) {
      const h = horrors[0];
      s.cine = { t: 0, len: C.HORROR_CINE, caster: h.A.side, victim: h.D.side, god: h.A.god };
      ev(s, 'horror', { lethal: false, caster: h.A.side });
    }
  }
  koCheck(s);
}

function firstOverlap(as, bs) {
  for (const a of as) for (const b of bs) if (overlap(a, b)) {
    return { x: trunc((max(a.x0, b.x0) + min(a.x1, b.x1)) / 2), y: trunc((max(a.y0, b.y0) + min(a.y1, b.y1)) / 2) };
  }
  return null;
}

function canBlock(D, data) {
  if (D.air || !BLOCKABLE.includes(D.act)) return false;
  const d = I.dirNow(D.inp);
  if (!I.isBack(d)) return false;
  const low = I.isDown(d);
  if (data.guard === 'low' && !low) return false;
  if (data.guard === 'overhead' && low) return false;
  return true;
}

function applyHit(s, h, horrors) {
  // amv: the attacker's move as it was when the hit was found (a trade may
  // have knocked the attacker out of it since).
  const { A, D, data, ent, at, amv } = h;
  if (ent && (ent.gone || ent.spent)) return;
  const dir = ent ? ent.facing : A.facing;
  const dCrouch = stanceOf(D) === 'crouch';
  const hs = C.HITSTOP[data.strength] ?? 8;
  // A `linger` entity (roots, the Dark Young) stays on screen, spent, to the end of its life.
  if (ent) { ent.hits--; if (ent.hits <= 0) { if (data.linger) ent.spent = true; else ent.gone = true; } }
  else { amv.hits++; amv.lastHit = amv.t; }

  // Parry (Thousand Masks): a hit (not a throw or a Horror) inside the parry window is
  // caught; the parrier answers at once with its counter move, turned to the attacker.
  if (D.act === 'move' && !data.horror) {
    const dm = moveOf(D);
    if (dm.parry && D.mv.t >= dm.parry.from && D.mv.t <= dm.parry.to) {
      if (ent && !ent.gone && !ent.spent) ent.gone = true;
      D.hitstop = C.PARRY_STOP;
      if (!ent) { A.hitstop = C.PARRY_STOP; amv.contact = max(amv.contact, 1); }
      const src = ent ? ent.x : A.x;
      D.facing = src > D.x ? 1 : src < D.x ? -1 : D.facing;
      startMove(s, D, { id: dm.parry.counter, used: [] });
      sound(s, 'block', D.side);
      ev(s, 'fx', { kind: 'parry', x: at.x, y: at.y, side: D.side });
      return;
    }
  }

  // Armour (Eye Bloom): the next hit is absorbed (not a Horror); the eyes close.
  if (D.armor > 0 && !data.horror) {
    D.armor = 0;
    D.hitstop = hs;
    if (!ent) { A.hitstop = hs; amv.contact = max(amv.contact, 1); }
    sound(s, data.sound?.block || 'block', D.side);
    ev(s, 'fx', { kind: 'absorb', x: at.x, y: at.y, strength: data.strength, side: D.side });
    return;
  }
  // A rolling rush (`recoil` px) stops on contact, hit or block: it bounces back off the
  // foe and goes straight to its recovery (balance pass: no rolling on through a guard).
  if (!ent && amv && data.recoil && amv.t < data.startup + data.active) {
    amv.t = data.startup + data.active - 1;
    A.vx = 0; A.push = -data.recoil * FP * A.facing; A.pushBy = -1;
  }
  if (canBlock(D, data)) {
    const low = I.isDown(I.dirNow(D.inp));
    D.mv = null; D.vx = 0; D.blockLow = low;
    setAct(D, 'blockstun'); D.at = 0; D.stun = data.blockstun; D.stun0 = data.blockstun;
    D.hp = max(0, D.hp - (data.chip || 0));
    D.push = (data.push || 0) * dir; D.pushBy = ent ? -1 : A.side;
    D.dread = min(C.DREAD_MAX, D.dread + C.DREAD_BLOCK);
    A.dread = min(C.DREAD_MAX, A.dread + trunc(((data.dread || 0) * C.DREAD_HIT) / 2));
    D.hitstop = hs;
    if (!ent) { A.hitstop = hs; amv.contact = max(amv.contact, 1); }
    sound(s, data.sound?.block || 'block', D.side);
    ev(s, 'fx', { kind: 'block', x: at.x, y: at.y, strength: data.strength, side: D.side });
    return;
  }

  const counter = D.act === 'move' && phaseOf(moveOf(D), D.mv.t) === 'startup';
  const wasAir = D.air;
  if (!ent) amv.contact = 2;
  A.dread = min(C.DREAD_MAX, A.dread + (data.dread || 0) * C.DREAD_HIT);
  D.dread = min(C.DREAD_MAX, D.dread + trunc(((data.dread || 0) * C.DREAD_HIT) / 2));
  D.hitstop = hs;
  if (!ent) A.hitstop = hs;
  D.mv = null; D.grab = null;
  if (data.horror) {
    horrors.push({ A, D });
    D.act = 'juggle'; D.at = 0; D.air = true; D.vy = data.launch.vy; D.vx = data.launch.vx * dir; D.juggle++;
    sound(s, data.sound?.hit, D.side);
    ev(s, 'fx', { kind: 'hit', x: at.x, y: at.y, strength: 'E', side: D.side });
    return;
  }
  const scale = C.SCALING[min(D.combo, C.SCALING.length - 1)];
  const dmg = max(1, trunc((data.damage * scale) / 100));
  D.combo++; D.comboDmg += dmg;
  D.hp = max(0, D.hp - dmg);
  if (data.madden) madden(s, D, getSet(A.god).madness, A.side);

  if (data.launch || data.knockdown || wasAir || D.act === 'juggle') {
    D.act = 'juggle'; D.at = 0; D.air = true; D.juggle++;
    D.vy = data.launch ? data.launch.vy : 5 * FP;
    D.vx = (data.launch ? data.launch.vx : 2 * FP) * dir;
    if (D.juggle > C.JUGGLE_MAX) D.jinv = true;
  } else {
    D.crouchHit = dCrouch;
    D.blockLow = false;
    setAct(D, 'hitstun'); D.at = 0;
    D.stun = data.hitstun + (counter ? C.COUNTER_STUN : 0); D.stun0 = D.stun;
    D.push = (data.push || 0) * dir; D.pushBy = ent ? -1 : A.side;
    D.vx = 0;
  }
  // The Key: on hit, the victim's position goes back 1 s (the oldest entry of its ring).
  if (data.rewind) {
    const i = D.histI * 2;
    const from = { x: D.x, y: D.y };
    const path = [];
    for (let k = 0; k < C.HIST_FRAMES; k += 10) { const j = ((D.histI + k) % C.HIST_FRAMES) * 2; path.push([D.hist[j], D.hist[j + 1]]); }
    D.x = clampWall(D, D.hist[i]); D.y = max(0, D.hist[i + 1]); D.push = 0; D.pushBy = -1;
    if (D.y > 0) D.air = true;
    ev(s, 'fx', { kind: 'rewind', side: D.side, from, to: { x: D.x, y: D.y }, path });
  }
  sound(s, data.sound?.hit || 'hit-medium', D.side);
  ev(s, 'fx', { kind: 'hit', x: at.x, y: at.y, strength: data.strength, side: D.side, counter, ent: ent ? ent.kind : null });
  if (counter) { sound(s, 'counter-hit', D.side); ev(s, 'counter', { side: A.side }); }
  if (D.combo > 1) ev(s, 'combo', { side: A.side, hits: D.combo, dmg: D.comboDmg });
}

// Madness: rotate the victim's directions (the caster's angle; again resets it).
export function madden(s, D, mad, by = -1) {
  D.mad = { angle: mad.angles[0], t: C.MADNESS_FRAMES, angles: mad.angles.slice(), i: 0, every: mad.every || 0, ct: mad.every || 0, warn: false, by };
  ev(s, 'madden', { side: D.side, angle: D.mad.angle });
  ev(s, 'announce', { line: 'madness' });
}

function tickMadness(s, f) {
  const m = f.mad;
  if (!m) return;
  m.t--;
  if (m.every) {
    m.ct--;
    if (m.ct <= 0) { m.i++; m.angle = m.angles[m.i % m.angles.length]; m.ct = m.every; ev(s, 'turn', { side: f.side, angle: m.angle }); }
    m.warn = m.ct <= C.MADNESS_WARN;
    if (m.warn && m.ct % 10 === 0) sound(s, 'rotation-tick', f.side);
  }
  if (m.t <= 0) { f.mad = null; ev(s, 'unmadden', { side: f.side }); }
}

// ───────────────────────────── throws ─────────────────────────────

function throws(s) {
  const tries = [];
  for (const A of s.f) {
    if (A.act !== 'move' || A.hitstop > 0) continue;
    const m = moveOf(A);
    if (!m.grab || A.mv.grabbed || phaseOf(m, A.mv.t) !== 'active') continue;
    const D = s.f[1 - A.side];
    if (D.air || NO_THROW.includes(D.act) || D.inv > 0) continue;
    if (D.act === 'move' && moveOf(D).throwInvuln && invulnerable(D)) continue;
    if (gap(A, D) > m.grab.reach) continue;
    tries.push({ A, D, m });
  }
  // Both throw at once: a tech (both break) when both are breakable.
  if (tries.length === 2 && tries.every((t) => t.m.grab.breakable)) {
    breakThrow(s, tries[0].A, tries[0].D);
    return;
  }
  const t = tries.length === 2 ? tries.find((x) => !x.m.grab.breakable) : tries[0];
  if (!t) return;
  const { A, D, m } = t;
  A.mv.grabbed = true;
  A.grab = { t: 0, move: m.id, back: A.mv.back, breakable: !!m.grab.breakable };
  setAct(A, 'throwing'); A.vx = 0;
  D.mv = null; D.vx = 0; D.push = 0;
  setAct(D, 'thrown');
  D.grab = { by: A.side, t: 0 };
  sound(s, 'throw-grab', A.side);
  ev(s, 'fx', { kind: 'grab', side: A.side });
}

function breakThrow(s, A, D) {
  for (const f of [A, D]) {
    f.mv = null; f.grab = null; setAct(f, 'recover');
    f.push = 40 * FP * (f.x < s.f[1 - f.side].x ? -1 : 1); f.pushBy = -1;
  }
  sound(s, 'throw-break');
  ev(s, 'fx', { kind: 'break', x: trunc((A.x + D.x) / 2) });
}

function runThrow(s, A, D) {
  const m = setOf(A).moves[A.grab.move];
  A.grab.t++;
  // After the release frame the thrower plays out its recovery poses.
  if (A.grab.done) { if (A.grab.t >= m.grab.frames) toNeutral(A); return; }
  // Hold the victim in front.
  const off = trunc((frontPx(A) + frontPx(D)) * FP) + 8 * FP;
  D.x = clampWall(D, A.x + A.facing * off);
  D.y = 0; D.facing = -A.facing;
  const rel = m.grab.release ?? m.grab.frames;
  // A throw may deal its damage before the release (Dagon's headbutt, then the hurl).
  const dealt = () => {
    if (A.grab.hit) return;
    A.grab.hit = true;
    const scale = C.SCALING[min(D.combo, C.SCALING.length - 1)];
    const dmg = max(1, trunc((m.grab.damage * scale) / 100));
    D.hp = max(0, D.hp - dmg);
    D.combo++; D.comboDmg += dmg;
  };
  if (m.grab.hitAt !== undefined && A.grab.t === m.grab.hitAt && A.grab.t < rel) {
    dealt();
    sound(s, 'hit-heavy', A.side);
    ev(s, 'fx', { kind: 'hit', x: D.x, y: 250 * FP, strength: 'H', side: D.side });
    if (D.hp <= 0) { D.grab = null; A.grab.done = true; koCheck(s); return; }
  }
  if (A.grab.t >= rel) {
    A.grab.done = true;
    let dir = A.facing;
    if (A.grab.back) { D.x = clampWall(D, A.x - A.facing * off); dir = -A.facing; D.facing = A.facing; }
    dealt();
    D.grab = null;
    D.act = 'juggle'; D.at = 0; D.air = true; D.juggle = C.JUGGLE_MAX; D.jinv = true;
    D.vy = 7 * FP; D.vx = m.grab.throwVx * dir;
    A.dread = min(C.DREAD_MAX, A.dread + (m.grab.dread || 6) * C.DREAD_HIT);
    D.dread = min(C.DREAD_MAX, D.dread + trunc(((m.grab.dread || 6) * C.DREAD_HIT) / 2));
    sound(s, m.sound?.hit || 'throw', A.side);
    ev(s, 'fx', { kind: 'hit', x: D.x, y: 150 * FP, strength: 'H', side: D.side });
    if (rel >= m.grab.frames) toNeutral(A);
    koCheck(s);
  }
}

function runThrown(s, D, A) {
  D.grab && D.grab.t++;
  if (A.act !== 'throwing') { if (D.act === 'thrown') toNeutral(D); return; }
  if (!A.grab.breakable || D.at > C.THROW_BREAK) return;
  const inp = D.inp, ok = (n) => I.age(inp, n) <= D.at + C.CHORD;
  const lm = ok('L') && ok('M') && I.together(I.downAt(inp, 'L'), I.downAt(inp, 'M'));
  if (ok('THROW') || lm) {
    I.consume(inp, 'THROW'); I.consume(inp, 'L'); I.consume(inp, 'M');
    breakThrow(s, A, D);
  }
}

// ───────────────────────────── rounds ─────────────────────────────

function koCheck(s) {
  const r = s.round;
  if (r.phase !== 'fight' && r.phase !== 'horror') return;
  const dead = s.f.filter((f) => f.hp <= 0);
  if (!dead.length) return;
  for (const f of dead) { f.mv = null; f.grab = null; f.act = 'ko'; f.at = 0; if (f.y > 0) f.air = true; }
  if (r.phase === 'horror') return;
  r.phase = 'ko'; r.t = 0;
  r.koWinner = dead.length === 2 ? null : 1 - dead[0].side;
  s.ents = [];
  ev(s, 'ko', { winner: r.koWinner });
  ev(s, 'announce', { line: 'sanity-lost' });
  sound(s, 'ko-melt');
}

function stepHorror(s, ins) {
  const h = s.horror;
  h.t++;
  const w = h.caster;
  const fresh = ins[w] & C.ATTACK_BITS & ~(h.prev || 0);
  h.prev = ins[w];
  if (fresh && s.cfg.horrorSkip[w] && h.t > 10) h.t = h.len;
  if (h.t >= h.len) {
    s.horror = null;
    s.round.horrorKO = true;
    s.round.phase = 'ko'; s.round.t = C.KO_FRAMES - 30;
    s.round.koWinner = w;
    // The Horror was the victim's end: it's already down behind the final picture.
    const v = s.f[1 - w];
    v.act = 'ko'; v.at = C.KO_DOWN; v.mv = null; v.grab = null; v.air = false; v.y = 0; v.vx = 0; v.vy = 0;
  }
}

function roundTick(s) {
  const r = s.round;
  if (r.phase === 'fight') {
    if (r.timer > 0) {
      r.timer--;
      if (r.timer === 0) {
        r.phase = 'timeup'; r.t = 0;
        const [a, b] = s.f;
        const pa = a.hp * b.maxHp, pb = b.hp * a.maxHp;
        r.koWinner = pa > pb ? 0 : pb > pa ? 1 : null;
        ev(s, 'announce', { line: 'time' });
      }
    }
  } else if (r.phase === 'ko') {
    if (r.t === 70 && r.koWinner !== null) setAct(s.f[r.koWinner], 'win');
    if (r.t >= C.KO_FRAMES) finishRound(s, r.koWinner);
  } else if (r.phase === 'timeup') {
    if (r.t === 40 && r.koWinner !== null) setAct(s.f[r.koWinner], 'win');
    if (r.t >= C.ROUND_END) finishRound(s, r.koWinner);
  }
}

function finishRound(s, winner) {
  const r = s.round;
  r.played++;
  r.results.push(winner === null ? -1 : winner);
  if (winner !== null) r.wins[winner]++;
  const need = trunc(s.cfg.rounds / 2) + 1;
  if (r.sudden) {
    if (winner !== null) return matchOver(s, winner);
    const story = s.cfg.mode === 'story' || s.cfg.mode === 'ladder';
    return story ? matchOver(s, 1 - s.cfg.humanSide) : matchOver(s, null);
  }
  if (winner !== null && r.wins[winner] >= need) return matchOver(s, winner);
  r.n++;
  if (r.played >= s.cfg.rounds) r.sudden = true;
  startRound(s);
}

function matchOver(s, winner) {
  s.match = { over: true, winner, draw: winner === null };
  s.round.phase = 'over';
  // A pose already under way carries on: the loser goes down once, the winner's
  // pose doesn't jump. Whoever was knocked out stays down, in a draw too.
  for (const f of s.f) {
    const act = winner === null ? 'idle' : f.side === winner ? 'win' : 'ko';
    if (f.act !== act && f.act !== 'ko') setAct(f, act);
    f.mv = null; f.vx = 0;
  }
  ev(s, 'match', { winner });
  ev(s, 'announce', { line: winner === null ? 'draw' : `player-${winner + 1}-wins` });
}

// Debug: end the fight now (winner 0/1, or null for a double KO), by Horror if asked.
export function forceFinish(s, winner, opts = {}) {
  if (s.match.over) return;
  if (s.round.phase === 'intro') { s.round.phase = 'fight'; for (const f of s.f) f.act = 'idle'; }
  if (opts.horror && winner !== null) {
    s.f[1 - winner].hp = 0;
    s.f[1 - winner].act = 'ko';
    s.horror = { t: 0, len: C.HORROR_FINISH, caster: winner, victim: 1 - winner, god: s.f[winner].god };
    s.round.phase = 'horror'; s.round.t = 0; s.round.koWinner = winner;
    return;
  }
  for (const f of s.f) if (winner === null || f.side !== winner) f.hp = 0;
  s.round.phase = 'fight';
  koCheck(s);
}

// Training: top a fighter back up between exchanges (full health, and/or a
// full Dread meter). The only way screens change a fighter's numbers.
export function refill(s, side, { hp = false, dread = false } = {}) {
  const f = s.f[side];
  if (hp) f.hp = f.maxHp;
  if (dread) f.dread = C.DREAD_MAX;
}

// Tests / tools: land `caster`'s Horror on the foe now, as a hit would (350 unscaled; a lethal
// one starts the finishing sequence, a non-lethal one the 90f cinematic and the fight goes on).
export function forceHorror(s, caster) {
  if (s.match.over) return;
  if (s.round.phase === 'intro') { s.round.phase = 'fight'; for (const f of s.f) f.act = 'idle'; }
  const A = s.f[caster], D = s.f[1 - caster];
  D.mv = null; D.grab = null;
  D.act = 'juggle'; D.at = 0; D.air = true; D.vy = 10 * FP; D.vx = 3 * FP * A.facing; D.juggle++;
  D.hp = max(0, D.hp - C.HORROR_DAMAGE); D.comboDmg += C.HORROR_DAMAGE;
  if (D.hp <= 0) {
    s.horror = { t: 0, len: C.HORROR_FINISH, caster, victim: D.side, god: A.god };
    s.round.phase = 'horror'; s.round.t = 0; s.round.koWinner = caster;
    ev(s, 'horror', { lethal: true, caster });
    ev(s, 'announce', { line: 'horror' });
  } else {
    s.cine = { t: 0, len: C.HORROR_CINE, caster, victim: D.side, god: A.god };
    ev(s, 'horror', { lethal: false, caster });
  }
}

// ───────────────────────────── hashing / cloning ─────────────────────────────

export function hash(s) {
  const str = JSON.stringify(s);
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(16).padStart(8, '0');
}
export const clone = (s) => JSON.parse(JSON.stringify(s));
export { B };
