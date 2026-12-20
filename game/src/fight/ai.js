// fight/ai.js: the CPU opponent (design "The CPU"). It plays like a person:
// each frame it writes the same screen-space bitmask a device would, which
// then goes through Madness rotation like anyone's. It never reads the live
// state of its foe: only `state.obs`, a ring of small per-frame observation
// records, delayed by its reaction time (its own fighter it reads from the
// newest record). Its RNG, plan queue and rolls live in state.ai[side].
// Levels 1–8 follow the design's table; each god can add a game plan through
// `ai.plan` in its move file (a hook; the generic plan is below).

import { B } from './consts.js';
import * as C from './consts.js';
import { getSet } from './roster.js';
import { rotateDirs } from './inputs.js';
import { int, chance } from './rng.js';

const { abs, min, max, trunc } = Math;
const OBS_LEN = 32;

// The design's level table (reaction frames, percentages, combo depth 1–7,
// Dread use, Madness behaviour) plus the deliberate-mistake rate, `think` (frames between
// neutral decisions) and five fundamentals that grow with the level (balance pass):
//   bp    % chance to punish a blocked unsafe move with the best button that fits its gap
//   space % of close-range pokes picked to actually reach (else any button)
//   read  % chance to keep out a foe who keeps swinging (3+ attack starts in 1 s)
//   jab   % (while keeping a swinging foe out) of answering one already on top with a jab
//   safe  % of close-range pokes swapped for one that is safe on block (levels 4+)
export const LEVELS = [null,
  { react: 28, block: 25, hl: 30, brk: 0, aa: 10, combo: 1, dread: 0, adjust: -1, slip: 100, mistake: 30, think: 20, mix: 0, bp: 5, space: 45, read: 0, jab: 0 },
  { react: 24, block: 40, hl: 40, brk: 10, aa: 20, combo: 2, dread: 1, adjust: -1, slip: 100, mistake: 26, think: 16, mix: 0, bp: 15, space: 45, read: 40, jab: 50 },
  { react: 20, block: 55, hl: 50, brk: 20, aa: 35, combo: 3, dread: 1, adjust: 240, slip: 50, snapAbove: 50, mistake: 19, think: 10, mix: 0, bp: 45, space: 50, read: 100, jab: 100 },
  { react: 15, block: 70, hl: 62, brk: 30, aa: 50, combo: 4, dread: 2, adjust: 240, slip: 40, mistake: 14, think: 7, mix: 0, bp: 50, space: 65, read: 100, safe: 10, jab: 100 },
  { react: 14, block: 78, hl: 66, brk: 40, aa: 60, combo: 4, dread: 3, adjust: 210, slip: 35, mistake: 10, think: 6, mix: 15, bp: 58, space: 75, read: 100, safe: 25, jab: 100 },
  { react: 10, block: 87, hl: 74, brk: 50, aa: 70, combo: 5, dread: 4, adjust: 180, slip: 30, mistake: 7, think: 5, mix: 25, bp: 70, space: 85, read: 100, safe: 40, jab: 100 },
  { react: 8, block: 90, hl: 72, brk: 60, aa: 80, combo: 6, dread: 5, adjust: 150, slip: 25, snap180: 40, snapAfter: 60, mistake: 6, think: 4, mix: 30, bp: 85, space: 92, read: 100, safe: 70, jab: 100 },
  { react: 2, block: 98, hl: 95, brk: 85, aa: 95, combo: 7, dread: 6, adjust: 120, slip: 20, snap180: 40, snapAfter: 60, mistake: 0, think: 3, mix: 35, bp: 100, space: 100, read: 100, safe: 80, jab: 100 },
];

export function createAI(level, seed, side, opts = {}) {
  const lv = max(1, min(8, level | 0));
  return {
    level: lv, side, rng: seed >>> 0, perfectLow: !!opts.perfectLow, tune: opts.tune || null,
    plan: [], cool: 0, rolls: {}, prevAct: 'idle', curAct: 'idle', madT: 0, turnA: 0, turnT: 0, slipT: 0, slipping: false, last: 0, ib: 0, comp: 0, foeAtk: -999, hold: null, dist: 0, comboN: 0, comboStart: 0, blockD: 4,
  };
}

// ── observation ring (written by the sim at the end of every step) ──
const ACT = ['idle', 'walk', 'crouch', 'guard', 'jumpsquat', 'jump', 'land', 'dash', 'backdash', 'move', 'hitstun', 'blockstun',
  'juggle', 'knockdown', 'getup', 'throwing', 'thrown', 'snap', 'recover', 'ko', 'win', 'intro', 'airdash', 'airbackdash'];
export function observe(s) {
  const rec = {
    fr: s.frame, ph: s.round.phase,
    f: s.f.map((f) => {
      const m = f.mv ? getSet(f.god).moves[f.mv.id] : null;
      return {
        x: trunc(f.x / C.FP), y: trunc(f.y / C.FP), vx: trunc(f.vx / 64), vy: trunc(f.vy / 64), a: ACT.indexOf(f.act), at: f.at,
        mid: f.mv ? f.mv.id : '', mt: f.mv ? f.mv.t : 0, ct: f.mv ? f.mv.contact : 0,
        ph: m ? (f.mv.t < m.startup ? 0 : f.mv.t < m.startup + m.active ? 1 : 2) : -1,
        hp: f.hp, max: f.maxHp, d: trunc(f.dread / 100), fa: f.facing, ma: f.mad ? f.mad.angle : 0, air: f.air ? 1 : 0,
        mt0: f.mad ? f.mad.t : 0, brk: f.act === 'thrown' ? 1 : 0, bl: f.blockLow ? 1 : 0,
      };
    }),
    e: s.ents.map((e) => { const d = getSet(e.god).ents[e.kind]; return { o: e.owner, x: trunc(e.x / C.FP), vx: trunc(e.vx / 64), f: d.field ? 1 : 0 }; }),
  };
  s.obs.push(rec);
  if (s.obs.length > OBS_LEN) s.obs.shift();
}
const act = (o) => ACT[o.a];

// Numpad intent (relative to facing) + buttons → screen-space device bits.
function toBits(d, btns, facing) {
  let bits = 0;
  const x = ((d - 1) % 3) - 1, y = trunc((d - 1) / 3) - 1;
  const sx = x * facing;
  if (sx > 0) bits |= B.RIGHT; else if (sx < 0) bits |= B.LEFT;
  if (y > 0) bits |= B.UP; else if (y < 0) bits |= B.DOWN;
  for (const b of btns) bits |= B[b];
  return bits;
}

// Plans are queues of { d, b: [buttons], n: frames }.
const P = (d, b = [], n = 1) => ({ d, b, n });
const press = (d, btn) => [P(d, [btn], 2), P(d, [], 1)];
const MOTION = {
  qcf: (btn) => [P(2, [], 2), P(3, [], 2), P(6, [btn], 2), P(5, [], 1)],
  qcb: (btn) => [P(2, [], 2), P(1, [], 2), P(4, [btn], 2), P(5, [], 1)],
  dp: (btn) => [P(6, [], 2), P(2, [], 2), P(3, [btn], 2), P(5, [], 1)],
};

// A special's input as a plan (its motion + button).
const special = (m) => MOTION[m.input.motion](m.input.btn);

// Per-god game plans (move file `ai.plan`), asked first at each neutral decision;
// they return a plan or null (then the generic neutral game decides).
const PLANS = {
  // Cthulhu walks in to grab: more forward walking at mid range, Tidal Grasp when in reach.
  grappler({ dist, rng, level, foeAct, incoming }) {
    // Close the gap on a zoner: dash in between its projectiles (levels 3+).
    if (level >= 3 && !incoming && dist > 280 && dist < 560 && foeAct !== 'jump' && rng(100) < 6 + 2 * level) return [P(6, [], 1), P(5, [], 1), P(6, [], 1), P(5, [], 4)];
    if (dist > 260 && dist < 520 && rng(100) < 30) return [P(6, [], 10 + rng(14))];
    if (level >= 2 && dist > 260 && dist < 420 && rng(100) < 10 && foeAct !== 'jump') return [P(9, [], 3)]; // hover jump-in (hold up)
    return null;
  },
  // Shoggoth rushes: Tekeli-li Rush from mid range, Eye Bloom now and then far away.
  rushdown({ dist, rng, level, set, spc, me }) {
    const r = set.ai;
    if (level >= 2 && dist > 230 && dist < 480 && rng(100) < 8 + 2 * level) return spc(r.rush[level >= 4 && rng(2) ? 1 : 0]);
    if (level >= 3 && dist > 480 && r.armor && rng(100) < 10) return spc(r.armor);
    if (dist > 230 && rng(100) < 25) return [P(6, [], 1), P(5, [], 1), P(6, [], 1), P(5, [], 4)]; // dash in
    void me;
    return null;
  },
  // Yog-Sothoth keeps away: All-in-One at range, the chain poke (5E) at its tip, the
  // Gate out of the corner or across a foe who rushes in, backdashes when crowded.
  keepaway({ dist, rng, level, set, spc, me, foe, foeAct }) {
    const r = set.ai;
    const cornered = abs(me.x) > 700 && Math.sign(me.x) === -Math.sign(foe.x - me.x);
    if (level >= 3 && r.teleport && (cornered || (dist < 200 && foeAct === 'dash')) && rng(100) < 14 + 3 * level) {
      return spc(r.teleport); // out behind the foe
    }
    if (dist < 170 && rng(100) < 30 - 2 * level) return [P(4, [], 1), P(5, [], 1), P(4, [], 1), P(5, [], 6)]; // backdash
    if (dist > 360 && r.proj && level >= 2 && rng(100) < 12 + level) return spc(r.proj[level >= 4 && rng(2) ? 1 : 0]);
    if (dist > 250 && dist < 340 && rng(100) < 8 + level) return press(5, 'E'); // chain lash at its tip
    if (dist > 360 && dist < 620 && rng(100) < 30) return [P(4, [], 8 + rng(10))]; // drift back, keep range
    if (level >= 4 && r.teleport && dist > 500 && rng(100) < 4) {
      const p = spc(r.teleport);
      if (!p) return null;
      p[p.length - 1] = P(4, [], 14); // hold back: re-appear in front of the foe, at range
      return p;
    }
    return null;
  },
  // Dagon brawls: swim-dashes in, Innsmouth Surge from mid range, Esoteric Order's
  // trap on a foe getting up (or idling at mid range), the odd jump-in.
  brawler({ dist, rng, level, set, spc, foeAct }) {
    const r = set.ai;
    if (r.trap && level >= 3 && dist > 150 && dist < 380 && (foeAct === 'knockdown' || foeAct === 'getup') && rng(100) < 15 + 3 * level) return spc(r.trap);
    if (r.rush && level >= 2 && dist > 220 && dist < 430 && rng(100) < 4 + level) return spc(r.rush[0]);
    if (r.trap && level >= 2 && dist > 200 && dist < 360 && foeAct === 'idle' && rng(100) < 5) return spc(r.trap);
    if (dist > 200 && rng(100) < 30) return [P(6, [], 1), P(5, [], 1), P(6, [], 1), P(5, [], 4)]; // swim-dash in
    if (level >= 3 && dist > 250 && dist < 380 && rng(100) < 7) return [P(9, [], 3)];
    if (dist > 200 && rng(100) < 30) return [P(6, [], 10 + rng(10))];
    return null;
  },
  // The Mi-Go fights from the air: jump-ins with an air dash or a Wing-Glide dive,
  // Brain Cylinder lobs from range, a Spore Cloud between itself and a rushing foe.
  aerial({ dist, rng, level, set, spc, foeAct }) {
    const r = set.ai;
    if (r.field && level >= 2 && dist > 170 && dist < 330 && rng(100) < 2 + (level >> 1)) return spc(r.field);
    if (r.proj && dist > 380 && rng(100) < 10 + 2 * level) return spc(r.proj[dist > 520 ? 1 : 0]); // zoning from level 1
    if (dist > 260 && dist < 520 && foeAct !== 'jump' && rng(100) < 8 + level) {
      if (r.glide && level >= 3 && rng(2)) return [P(9, [], 3), P(5, [], 9 + rng(6)), ...MOTION.qcf('H')];
      return [P(9, [], 3), P(5, [], 7 + rng(5)), P(6, [], 1), P(5, [], 1), P(6, [], 1), P(5, [], 8)]; // jump, air dash in
    }
    if (dist < 160 && rng(100) < 15) return [P(4, [], 1), P(5, [], 1), P(4, [], 1), P(5, [], 6)]; // backdash out
    return null;
  },
  // The King in Yellow zones from the tip of his reach: the mantle lash and 5E at long
  // range, the Yellow Sign laid ahead (or on a foe getting up), Mist of Hali on a foe
  // walking in, backdashing when crowded.
  zoner({ dist, rng, level, set, spc, foeAct }) {
    const r = set.ai;
    if (r.trap && level >= 2 && (foeAct === 'knockdown' || foeAct === 'getup') && dist > 140 && dist < 300 && rng(100) < 30 + level) return spc(r.trap);
    if (r.field && level >= 2 && dist > 180 && dist < 330 && (foeAct === 'walk' || foeAct === 'dash') && rng(100) < 8 + level) return spc(r.field);
    if (r.poke && dist > 260 && dist < 360 && rng(100) < 6 + level) return spc(r.poke[dist > 320 ? 1 : 0]); // from level 1
    if (dist > 240 && dist < 330 && rng(100) < 8 + level) return press(5, 'E');
    if (r.trap && level >= 3 && dist > 420 && rng(100) < 8) return spc(r.trap);
    if (dist < 160 && rng(100) < 18) return [P(4, [], 1), P(5, [], 1), P(4, [], 1), P(5, [], 6)];
    if (dist > 360 && dist < 600 && rng(100) < 25) return [P(6, [], 8 + rng(8))];
    return null;
  },
  // Shub-Niggurath plays set-play from range: goat kids across the floor, roots under a
  // foe standing at range, the Dark Young to cover an approach or a knockdown; 5E at
  // the horns' reach; a backdash when crowded (her body is long, distances are larger).
  setplay({ dist, rng, level, set, spc, foeAct }) {
    const r = set.ai;
    if (r.minion && level >= 2 && (foeAct === 'knockdown' || foeAct === 'getup') && dist < 520 && rng(100) < 25 + 4 * level) return spc(r.minion);
    if (r.roots && level >= 2 && dist > 300 && dist < 620 && (foeAct === 'idle' || foeAct === 'crouch' || foeAct === 'block') && rng(100) < 8 + 2 * level) return spc(r.roots);
    if (r.proj && dist > 380 && rng(100) < 10 + 2 * level) return spc(r.proj[level >= 4 && rng(2) ? 1 : 0]); // from level 1
    if (r.minion && level >= 3 && dist > 400 && dist < 600 && foeAct === 'walk' && rng(100) < 8) return spc(r.minion);
    if (dist > 300 && dist < 370 && rng(100) < 4 + 2 * level) return press(5, 'E');
    if (dist < 220 && rng(100) < 14) return [P(4, [], 1), P(5, [], 1), P(4, [], 1), P(5, [], 6)];
    if (dist > 400 && dist < 700 && rng(100) < 22) return [P(4, [], 8 + rng(8))];
    return null;
  },
  // Nyarlathotep tricks: the gem at range, Black Pharaoh's Step behind or above the
  // foe (a cross-up / an overhead from the sky), the tendril's overhead lash up close.
  trickster({ dist, rng, level, set, spc, foeAct }) {
    const r = set.ai;
    if (r.proj && level >= 2 && dist > 360 && rng(100) < 16) return spc(r.proj[0]);
    if (r.teleport && level >= 3 && dist > 300 && (foeAct === 'idle' || foeAct === 'crouch' || foeAct === 'guard') && rng(100) < 3 + level) return spc(rng(3) ? r.teleport : r.overhead);
    if (r.teleport && level >= 2 && (foeAct === 'knockdown' || foeAct === 'getup') && dist < 300 && rng(100) < 18) return spc(r.teleport);
    if (dist > 160 && dist < 230 && rng(100) < 10) return press(5, 'E');
    return null;
  },
  // The Elder Thing turtles and pokes: guards more, Star-Head Flare and the Whistle
  // from range, Fan Gust to clear a foe that crowds it, long 5L / 2L pokes.
  turtle({ dist, rng, level, set, spc, foeAct }) {
    const r = set.ai;
    if (r.wind && level >= 2 && dist < 200 && ['walk', 'dash', 'idle'].includes(foeAct) && rng(100) < 6 + 2 * level) return spc(r.wind);
    if (dist > 380 && level >= 2) {
      if (r.minion && rng(100) < 6 + level) return spc(r.minion);
      if (r.proj && rng(100) < 12 + 2 * level) return spc(r.proj[level >= 4 && rng(2) ? 1 : 0]);
    }
    if (dist > 200 && dist < 330 && rng(100) < 12) return [P(rng(2) ? 4 : 1, [], 10 + rng(12))]; // wait at the edge, guarding
    if (level >= 3 && dist > 260 && dist < 420 && !['move', 'jump'].includes(foeAct) && rng(100) < 4 + level) return [P(6, [], 1), P(5, [], 1), P(6, [], 1), P(5, [], 4)]; // dash in
    if (dist > 190 && dist < 270 && rng(100) < 18) return press(rng(2) ? 5 : 2, rng(2) ? 'M' : 'L');
    return null;
  },
};

// `tune` (harness experiments): per-CPU overrides of its level's table row.
const rowOf = (ai) => (ai.tune ? { ...LEVELS[ai.level], ...ai.tune } : LEVELS[ai.level]);

export function think(s, side) {
  const ai = s.ai[side];
  const L = rowOf(ai);
  const obs = s.obs;
  if (!obs.length) return 0;
  const now = obs[obs.length - 1];
  const seen = obs[max(0, obs.length - 1 - L.react)];
  const me = now.f[side], foe = seen.f[1 - side];
  const foeNow = now.f[1 - side];
  const set = getSet(s.f[side].god);
  if (now.ph !== 'fight' && now.ph !== 'intro') { ai.plan = []; return 0; }

  // My action last frame and this frame (for "just left blockstun / getup").
  ai.prevAct = ai.curAct || 'idle';
  ai.curAct = act(me);
  // A string ends when I leave my moves (checked every frame, also while a plan runs).
  if (ai.curAct !== 'move') { ai.comboStart = 0; ai.chainN = 0; }
  // The foe's HP before my current combo (the last frame it was free).
  if (!['hitstun', 'juggle', 'knockdown', 'thrown'].includes(act(foeNow))) ai.strHp = foeNow.hp;
  // Count my move instances (a key for one confirm per move; hitstop freezes mt, not the frame).
  if (me.mid && (me.mid !== ai.myMid || me.mt < ai.myMt)) ai.mvSeq = (ai.mvSeq || 0) + 1;
  ai.myMid = me.mid; ai.myMt = me.mt;
  // Madness bookkeeping: how long maddened (madT), and how long at this angle
  // (turnT: Yog-Sothoth's and Nyarlathotep's Madness keeps turning).
  if (me.ma) ai.madT++; else ai.madT = 0;
  if (me.ma !== ai.turnA) { ai.turnA = me.ma; ai.turnT = 0; } else ai.turnT++;
  let intent = null;

  // Snap Out choices (levels 3, 7, 8).
  if (me.ma && act(me) !== 'snap' && ai.madT > L.react) {
    const hpPct = (me.hp * 100) / me.max;
    if ((L.snapAbove && ai.madT > L.react + 30 && hpPct > L.snapAbove) || (L.snap180 && ai.madT > L.snapAfter && me.ma === 180 && hpPct > L.snap180)) {
      if (!ai.rolls.snap) { ai.rolls.snap = 1; ai.plan = []; return dev(ai, me, P(5, ['SNAP'], 2)); }
    }
  } else ai.rolls.snap = 0;

  // Throw break: one roll per grab.
  if (me.brk) {
    if (ai.rolls.grab === undefined) ai.rolls.grab = chance(ai, L.brk) ? 1 : 0;
    if (ai.rolls.grab && me.at >= 2) return dev(ai, me, P(5, me.at & 1 ? ['THROW'] : [], 1));
    return 0;
  }
  delete ai.rolls.grab;

  // Panic (levels 1–3 while maddened, until they adjust): confusion, never a freeze.
  if (me.ma && ai.level <= 3 && (L.adjust < 0 || ai.madT < L.adjust)) {
    if (!ai.plan.length || ai.plan[0].panic !== true) ai.plan = panicPlan(ai);
  }

  if (ai.plan.length) {
    const st = ai.plan[0];
    intent = st;
    if (--st.n <= 0) ai.plan.shift();
    return dev(ai, me, intent);
  }

  intent = decide(s, ai, L, set, me, foe, foeNow, seen) || P(5);
  return dev(ai, me, intent);
}

// Turn an intent into device bits, counter-rotating for Madness once the
// CPU has adjusted (with level-based slips).
function dev(ai, me, st) {
  let bits = toBits(st.d, st.b || [], me.fa || 1);
  ai.ib = bits; // the intent, before any Madness counter-rotation
  const L = rowOf(ai);
  if (me.ma && !st.panic) {
    // It works out the new directions after `adjust` frames, and again (in a third
    // of the time) whenever the Madness turns; until then, and in each slip, they come out raw.
    const adjusted = L.adjust >= 0 && ai.turnT >= (ai.madT > ai.turnT + 1 ? trunc(L.adjust / 3) : L.adjust);
    if (ai.slipT > 0) ai.slipT--;
    else { ai.slipping = chance(ai, L.slip); ai.slipT = 20; }
    ai.comp = adjusted && !ai.slipping ? 1 : 0;
    if (ai.comp) bits = rotateDirs(bits, 360 - me.ma);
  } else ai.comp = 0;
  // Never chord by accident: hitstop freezes the input buffer's ages, so an H and an E pressed
  // up to ~16 frames apart can still read as the H+E Madness chord. Drop the second one.
  const prev = ai.last || 0;
  ai.fc = (ai.fc || 0) + 1;
  if (!st.panic) {
    const newH = (bits & B.H) && !(prev & B.H), newE = (bits & B.E) && !(prev & B.E);
    if (newE && !newH && ai.fc - (ai.hAt || -99) <= 16) bits &= ~B.E;
    else if (newH && !newE && ai.fc - (ai.eAt || -99) <= 16) bits &= ~B.H;
  }
  if ((bits & B.H) && !(prev & B.H)) ai.hAt = ai.fc;
  if ((bits & B.E) && !(prev & B.E)) ai.eAt = ai.fc;
  ai.last = bits;
  return bits;
}

function panicPlan(ai) {
  const r = int(ai, 10);
  const mark = (arr) => arr.map((p) => ({ ...p, panic: true }));
  if (r < 2) { // dizzy wobble (0.5 s): sway left and right
    const out = [];
    for (let i = 0; i < 6; i++) out.push(P(i & 1 ? 4 : 6, [], 5));
    return mark(out);
  }
  if (r < 5) return mark([P([4, 6, 7, 9, 1, 3, 2, 8][int(ai, 8)], [], 10 + int(ai, 20))]);
  const btn = ['L', 'M', 'H', 'E'][int(ai, 4)];
  return mark([P([5, 6, 4, 2][int(ai, 4)], [btn], 2), P(5, [], 2 + int(ai, 4)), P(5, [['L', 'M', 'H', 'E'][int(ai, 4)]], 2), P(5, [], 3)]);
}

// How far a move reaches (px from the feet, facing right), from its active
// frames' hitboxes. Static data, cached outside state.
const REACH = new Map();
function reachOf(god, m) {
  const key = `${god}/${m.id}`;
  if (REACH.has(key)) return REACH.get(key);
  const set = getSet(god);
  let r = m.grab ? trunc(m.grab.reach / C.FP) + 40 : 0;
  const frames = set.boxes.clips[m.clip]?.frames || [];
  for (const f of m.poses.active) {
    for (const b of (m.boxes?.[f]?.hit || frames[f]?.hit || [])) r = max(r, b[0] + b[2]);
  }
  REACH.set(key, r);
  return r;
}

// Does a god have a standing overhead normal?
const overheadNormal = (god) => Object.values(getSet(god).moves).some((m) => m.kind === 'normal' && m.input.stance === 'stand' && m.guard === 'overhead');
// A god's pushbox front (stand), px from its feet.
const frontOf = (god) => { const pb = getSet(god).pushbox.stand; return pb[0] + pb[2]; };
// How far a god's body (its idle hurtboxes) sticks out past its pushbox front: what a
// poke must reach is the body, not the pushbox (balance pass; static, cached).
const HURT = new Map();
const hurtOff = (god) => {
  if (!HURT.has(god)) {
    const set = getSet(god);
    let r = -999;
    (set.boxes.clips.idle?.frames || []).forEach((f, i) => { for (const b of (set.boxOverrides.idle?.[i]?.hurt || f.hurt)) r = max(r, b[0] + b[2]); });
    HURT.set(god, r > -999 ? r - frontOf(god) : 0);
  }
  return HURT.get(god);
};
// The capsule's 5M reach past its body (the reference the thresholds were tuned on).
let CAPS = null;
const capsuleReach = () => {
  if (CAPS === null) { try { const c = getSet('capsule'); CAPS = reachOf('capsule', c.moves['5M']) - frontOf('capsule'); } catch { CAPS = 114; } }
  return CAPS;
};

function guardOf(god, mid) {
  if (!mid) return 'mid';
  const m = getSet(god).moves[mid];
  return m ? (m.guard || 'mid') : 'mid';
}

function decide(s, ai, L, set, me, foe, foeNow, seen) {
  const side = ai.side;
  const foeGod = s.f[1 - side].god;
  // Distances are read as if both were capsules (pushbox fronts 38 + 38 = 76 px), so the
  // thresholds below fit every body size: dist = 76 + the gap between the pushboxes.
  const myF = frontOf(set.id), foeF = frontOf(foeGod);
  const dist = abs(foe.x - me.x) - (myF + foeF) + 76;
  ai.dist = dist;
  const foeOff = hurtOff(foeGod) - 6, myOff = hurtOff(set.id) - 6; // the capsule's own is 6
  ai.foeOff = foeOff;
  const myAct = act(me), foeAct = act(foe);
  const mistake = () => chance(ai, L.mistake);
  const moves = set.moves;
  const has = (id) => !!moves[id];
  // The god's special roles (move file `ai`): anti-air, command grab, projectiles, rush, armour.
  const roles = set.ai || {};
  const aa = roles.aa && moves[roles.aa] ? roles.aa : null;
  const projIds = (roles.proj || []).filter(has);
  const spc = (id) => special(moves[id]);

  // ── my move made contact: confirm into chains, specials, meter ──
  if (myAct === 'move' && me.ct > 0 && me.ph >= 1) {
    const m = moves[me.mid];
    const key = `c${ai.mvSeq}`;
    if (ai.rolls.combo !== key) {
      ai.rolls.combo = key;
      ai.chainN = (ai.chainN || 0) + 1; // every move of this string that connected
      ai.comboN = (m.kind === 'normal' && ai.comboStart) ? ai.comboN + 1 : 1;
      if (m.kind === 'normal' && !ai.comboStart) ai.comboStart = 1;
      const plan = followUp(s, ai, L, set, me, foeNow, m);
      if (plan) { ai.plan = plan; const st = ai.plan[0]; if (--st.n <= 0) ai.plan.shift(); return st; }
    }
  }
  if (myAct !== 'move') { ai.comboStart = 0; ai.chainN = 0; }

  // ── air: press an attack on the way down near the foe ──
  if (me.air && myAct === 'jump') {
    if (dist < 170 && me.vy < 0 && me.y < 190 && !ai.rolls.jumpAtk) {
      ai.rolls.jumpAtk = 1;
      return P(5, [chance(ai, 50) ? 'H' : 'M'], 2);
    }
    return P(5);
  }
  ai.rolls.jumpAtk = 0;

  // ── juggles (combo 5+, design "+ juggles"): the foe I launched is still up in reach,
  //    and I am free: hit it again (my anti-air special, else my H) ──
  if (L.combo >= 5 && act(foeNow) === 'juggle' && foeNow.y > 30 && ['idle', 'walk', 'crouch', 'land'].includes(myAct)) {
    const dj = abs(foeNow.x - me.x) - (myF + foeF) + 76;
    const key = `ju${s.frame - foeNow.at}`;
    if (ai.rolls.ju !== key) {
      ai.rolls.ju = key;
      const aaJ = roles.aa && moves[roles.aa] && !moves[roles.aa].grab && moves[roles.aa].damage ? moves[roles.aa] : null;
      if (chance(ai, 40 + 6 * ai.level)) {
        if (aaJ && dj <= reachOf(set.id, aaJ) - myF + 76 + foeOff) return run(ai, special(aaJ));
        if (moves['5H'] && dj <= reachOf(set.id, moves['5H']) - myF + 76 + foeOff) return run(ai, press(5, 'H'));
      }
    }
  }

  // ── defence: the foe's move, a jump-in or a projectile ──
  const foeAttacking = foeAct === 'move' && foe.ph <= 1 && !getSet(foeGod).moves[foe.mid]?.grab;
  if (foeAct === 'move') {
    ai.foeAtk = seen.fr;
    // Count the foe's attack starts (a person notices a foe who keeps swinging).
    if (foe.mid !== ai.foeMid || foe.mt < ai.foeMt) ai.foeStarts = [...(ai.foeStarts || []).slice(-3), seen.fr];
    ai.foeMid = foe.mid; ai.foeMt = foe.mt;
  } else ai.foeMid = '';
  const mashing = (ai.foeStarts || []).filter((k) => seen.fr - k < 60).length >= 3;
  const inRange = dist < 330;
  const myStunned = ['hitstun', 'knockdown', 'getup', 'juggle', 'thrown', 'throwing', 'snap', 'recover'].includes(myAct);
  if (myAct === 'blockstun') {
    // Note what I am blocking (I felt it land), for a punish when the blockstun ends.
    ai.blk = act(foeNow) === 'move' ? foeNow.mid : null;
    return P(ai.blockD || 4);
  }
  // Wake-up guard: down and getting up, hold down-back (rolled once per knockdown, block %),
  // and keep it for a few frames after standing (meaty traps, okizeme).
  if (myAct === 'knockdown' || myAct === 'getup') {
    if (ai.rolls.wake === undefined) ai.rolls.wake = chance(ai, L.block) && !chance(ai, L.mistake);
    if (ai.rolls.wake) { ai.wakeT = s.frame + 12; return P(1); }
    return P(5);
  }
  delete ai.rolls.wake;
  if (myStunned) return P(5);
  if (ai.wakeT > s.frame && foeAct !== 'jump') return P(1);
  // Block punish: out of blockstun, if the blocked move leaves a gap, the best button that
  // fits it (frame-data knowledge grows with the level: bp %).
  if (ai.prevAct === 'blockstun' && ai.blk && act(foeNow) === 'move' && foeNow.mid === ai.blk) {
    ai.blk = null;
    const fm = getSet(foeGod).moves[foeNow.mid];
    const gapF = fm ? fm.total - foeNow.mt : 0;
    const dNow = abs(foeNow.x - me.x) - (myF + foeF) + 76;
    if (fm && !fm.spawn && gapF >= 5 && chance(ai, L.bp)) {
      const pick = punisher(set, gapF, dNow - foeOff, myF, horrorOK(L, me, foeNow));
      if (pick) return run(ai, pick);
    }
  }

  // Anti-air: one roll per jump.
  const jumpIn = foeAct === 'jump' || (foeAct === 'move' && getSet(foeGod).moves[foe.mid]?.input.stance === 'air');
  if (foe.air && foe.y > 50 && dist < 320 && jumpIn) {
    const key = `aa${seen.fr - foe.at}`;
    if (ai.rolls.aaKey !== key) { ai.rolls.aaKey = key; ai.rolls.aa = chance(ai, L.aa); }
    if (ai.rolls.aa && dist < 230 && foe.y > 70 && ['idle', 'walk', 'crouch', 'guard'].includes(myAct)) {
      ai.rolls.aa = false;
      // No anti-air at all (Nyarlathotep): step out from under the jump instead.
      if (roles.aaStep) return run(ai, spc(roles.aaStep));
      if (aa && (ai.level >= 3 || chance(ai, 50))) return run(ai, spc(aa));
      return run(ai, press(5, roles.aaNormal || 'E'));
    }
    if (!ai.rolls.aa && dist < 260) {
      // Block the jump-in (stand), with the block roll.
      const b = blockIntent(ai, L, 'overhead', `j${seen.fr - foe.at}`);
      if (b) return b;
    }
  }

  // A parry (Thousand Masks) against a slow-starting button, read in its startup (levels 3+).
  if (roles.parry && foeAttacking && foe.ph === 0 && dist < 260 && ai.level >= 3) {
    const key = `pa${seen.fr - foe.mt}`;
    if (ai.rolls.parryKey !== key) {
      ai.rolls.parryKey = key;
      const fm0 = getSet(foeGod).moves[foe.mid];
      if (fm0 && fm0.startup - foe.mt >= 12 && chance(ai, 6 * ai.level) && !mistake()) return run(ai, spc(roles.parry));
    }
  }
  if (foeAttacking && inRange) {
    const g = guardOf(foeGod, foe.mid);
    const b = blockIntent(ai, L, g, `m${foe.mid}${seen.fr - foe.mt}`);
    if (b) return b;
  }
  // Projectile coming.
  const proj = seen.e.find((e) => e.o !== side && !e.f && abs(e.x - me.x) < 280 && Math.sign(me.x - e.x) === Math.sign(e.vx));
  if (proj) {
    // One roll per projectile (block and jump); jump it only when it is the last of
    // a stream (a jump over the first orb of three lands in the next), else block.
    const pd = abs(proj.x - me.x);
    if (pd > (ai.projD ?? 9999) + 30) ai.projGen = (ai.projGen || 0) + 1; // a new projectile
    ai.projD = pd;
    const key = `p${ai.projGen || 0}`;
    const stream = seen.e.filter((e) => e.o !== side && !e.f && Math.sign(me.x - e.x) === Math.sign(e.vx)).length;
    if (ai.rolls.projKey !== key) { ai.rolls.projKey = key; ai.rolls.projJump = ai.level >= 4 && stream === 1 && chance(ai, 25 + 5 * ai.level) && abs(proj.x - me.x) > 150; }
    if (ai.rolls.projJump) return run(ai, [P(9, [], 6)]);
    const b = blockIntent(ai, L, 'mid', `pr${ai.projGen || 0}`);
    if (b) return b;
  }

  // ── punish: what is left of the foe's move after my reaction delay ──
  const fm = foeAct === 'move' ? getSet(foeGod).moves[foe.mid] : null;
  const left = fm ? fm.total - foe.mt - L.react : (foeAct === 'land' || foeAct === 'recover') ? 12 - foe.at - L.react : -99;
  const whiffs = fm && !fm.spawn && (foe.ct > 0 || foe.ph === 2 || dist > reachOf(foeGod, fm) - foeF + 38 + 40 + myOff);
  if ((whiffs || !fm) && left >= 7 && dist < 260) {
    const key = `w${seen.fr - (fm ? foe.mt : foe.at)}`;
    if (ai.rolls.punish !== key) {
      ai.rolls.punish = key;
      if (chance(ai, 25 + ai.level * 9) && !mistake()) {
        if (spendMad(L, me) && L.dread >= 2 && has('madness') && dist < 170 && !foe.ma && left >= 20) return run(ai, press(5, 'MAD'));
        if (dist < 140 && aa && ai.level >= 4 && left >= 6) return run(ai, spc(aa));
        // Levels 5+ whiff-punish at range with the longest normal that still gets there in time.
        if (ai.level >= 5 && dist >= 170) {
          const far = ['5E', '5H', '2H'].map((id) => moves[id]).find((mv) => mv && mv.startup + 2 <= left && dist <= reachOf(set.id, mv) - myF + 76 + 20 + foeOff);
          if (far) return run(ai, press(far.input.stance === 'crouch' ? 2 : 5, far.input.btn));
        }
        const pun = chance(ai, L.space) && punisher(set, left, dist - foeOff, myF, horrorOK(L, me, foeNow));
        if (pun) return run(ai, pun);
        if (dist < 200) return run(ai, pressB(set, dist < 150 ? 5 : 2, 'M'));
        if (left >= 16) return run(ai, [P(6, [], 6), ...press(2, 'M')]);
      }
    }
  }

  // Gain ground on a foe stuck in a long recovery out of reach (a zoner's whiffed or blocked
  // lash): dash in (space %, once per foe move).
  if (fm && left >= 18 && dist >= 260 && dist < 480 && !fm.spawn) {
    const key = `g${seen.fr - foe.mt}`;
    if (ai.rolls.gain !== key) {
      ai.rolls.gain = key;
      if (chance(ai, L.space - 20)) return run(ai, [P(6, [], 1), P(5, [], 1), P(6, [], 1), P(5, [], 4)]);
    }
  }

  // ── Dread spending in neutral ──
  if (me.d >= 100 && L.dread >= 3 && dist < 300 && !foeAttacking && myAct !== 'move') {
    const lethal = foeNow.hp <= C.HORROR_DAMAGE;
    if (lethal && chance(ai, 10)) return run(ai, [...MOTION.qcf('MAD')]); // (else it waits for an opening: punisher)
  }
  if (spendMad(L, me) && !foe.ma && has('madness') && dist < 190) {
    if ((L.dread === 1 && int(ai, 1000) < 4) || (L.dread >= 2 && foeAct === 'land' && chance(ai, 30))) {
      return run(ai, press(5, 'MAD'));
    }
  }

  // ── right after blocking: jab back (a person's habit; beats slow buttons) ──
  const wasBlocking = ai.prevAct === 'blockstun' || ai.prevAct === 'guard';
  // A reversal anti-air (strike-invulnerable) out of blockstun or getup beats mashing (levels 3+).
  const wasDown = ai.prevAct === 'getup' || wasBlocking;
  if (wasDown && ai.level >= 3 && myAct !== 'blockstun' && myAct !== 'getup' && dist < 150 && aa
      && foeAct === 'move' && foe.ph <= 1 && chance(ai, 3 * ai.level) && !mistake()) {
    return run(ai, spc(aa));
  }
  if (wasBlocking && myAct !== 'blockstun' && dist < 170 && chance(ai, 15 + 8 * ai.level) && !mistake()) {
    return run(ai, pressB(set, chance(ai, 60) ? 2 : 5, chance(ai, 25 + 5 * ai.level) ? 'L' : 'M'));
  }

  // ── a foe who keeps swinging (3+ attack starts in 1 s): keep it out (read %, rolled twice
  //    a second). Wait just outside its reach, stick the longest quick poke out as it walks
  //    in, guard when it is already on top (the block punish answers) ──
  if (mashing && dist < 420 && !['knockdown', 'getup', 'hitstun', 'juggle'].includes(foeAct)) {
    if ((ai.turtleRoll || 0) <= s.frame) {
      ai.turtleRoll = s.frame + 30;
      ai.turtle = chance(ai, L.read) && !mistake() ? s.frame + 30 : 0;
      ai.turtleLow = (ai.perfectLow && !overheadNormal(foeGod)) || chance(ai, overheadNormal(foeGod) ? 45 : 65);
    }
    if (ai.turtle > s.frame) {
      const pk = ['5M', '2M', '5L', '2L'].map((id) => moves[id]).filter((mv) => mv && mv.startup <= 9)
        .sort((a, b) => reachOf(set.id, b) - reachOf(set.id, a))[0];
      const R = pk ? reachOf(set.id, pk) - myF + 76 + foeOff : 0;
      if (pk && dist <= R && dist >= R - 70 && (ai.pokeAt || 0) <= s.frame) {
        ai.pokeAt = s.frame + pk.total + 2;
        return run(ai, press(pk.input.stance === 'crouch' ? 2 : 5, pk.input.btn));
      }
      if (dist > R) return P(5);
      // On top of me: an invulnerable reversal (the anti-air special) now and then, else a jab.
      const rev = aa && moves[aa].damage && !moves[aa].grab ? moves[aa] : null;
      if (rev && (ai.pokeAt || 0) <= s.frame && dist <= reachOf(set.id, rev) - myF + 76 + foeOff && chance(ai, 30)) {
        ai.pokeAt = s.frame + rev.total + 2;
        return run(ai, special(rev));
      }
      if (L.jab && chance(ai, L.jab) && (ai.pokeAt || 0) <= s.frame) {
        const jab = ['2L', '5L'].map((id) => moves[id]).find((mv) => mv && dist <= reachOf(set.id, mv) - myF + 76 + foeOff);
        if (jab) { ai.pokeAt = s.frame + jab.total + 2; return run(ai, press(jab.input.stance === 'crouch' ? 2 : 5, 'L')); }
      }
      return P(ai.turtleLow ? 1 : 4);
    }
  }

  // ── neutral game: a decision every `think` frames ──
  if (ai.cool > 0) { ai.cool--; return ai.hold || P(5); }
  ai.cool = trunc(L.think / 2) + int(ai, L.think);
  const plan = typeof roles.plan === 'function' ? roles.plan : PLANS[roles.plan];
  if (plan) {
    const incoming = seen.e.some((e) => e.o !== side && !e.f && Math.sign(me.x - e.x) === Math.sign(e.vx));
    // A minion the plan keeps summoning rests a while (a person varies;
    // Shub-Niggurath's Dark Young came ~10 times in 15 s): summoned twice in the
    // last 6 s, the plan skips it (and falls through to its other ideas).
    // (Traps, fields and projectiles keep their rates: the harness balance leans on them.)
    ai.used = (ai.used || []).filter(([, fr]) => s.frame - fr < 360);
    const setPlay = new Set([roles.minion].filter(Boolean));
    const spcVaried = (id) => {
      if (!setPlay.has(id)) return spc(id);
      if (ai.used.filter(([u]) => u === id).length >= 2) return null;
      ai.used.push([id, s.frame]);
      return spc(id);
    };
    const p = plan({ ai, L, level: ai.level, me, foe, foeAct, dist, set, spc: spcVaried, incoming, chance: (n) => chance(ai, n), rng: (n) => int(ai, n), mistake });
    if (p) return run(ai, p);
  }
  const r = int(ai, 100);
  // Poke range: the capsule's 190, plus how much further this god's 5M reaches past its own body.
  const pokeR = moves['5M'] ? max(190, 190 + (reachOf(set.id, moves['5M']) - myF) - capsuleReach()) : 190;
  if (mistake()) {
    // A deliberate mistake: a poke at the wrong time (it whiffs or gets punished).
    ai.hold = null;
    return run(ai, press(r < 50 ? 5 : 2, r < 70 ? 'M' : 'H'));
  }
  const ownProj = seen.e.some((e) => e.o === side);
  if (dist > 420) {
    if (r < 18 && projIds.length && !ownProj && ai.level >= 2) return run(ai, spc(projIds[int(ai, projIds.length)]));
    if (r < 32) return run(ai, [P(6, [], 1), P(5, [], 1), P(6, [], 1), P(5, [], 6)]);
    if (r < 40 && ai.level >= 3) return run(ai, [P(9, [], 3)]);
    ai.hold = P(6); return ai.hold;
  }
  if (dist > pokeR) {
    // Footsies: against a foe who keeps swinging, wait at the edge of their
    // reach (guarding) and punish the whiff, rather than walk into it.
    const busy = seen.fr - ai.foeAtk < 90;
    if (busy && dist < 330 && chance(ai, L.block)) { ai.hold = P(chance(ai, 50) ? 4 : 1); return ai.hold; }
    if (r < 12 && projIds.length && !ownProj && ai.level >= 2) return run(ai, spc(projIds[projIds.length - 1]));
    if (r < 22 && ai.level >= 2) return run(ai, [P(9, [], 3)]);
    if (r < 34) { ai.hold = P(4); return ai.hold; }
    if (r < 42) {
      // A footsie poke: the god's longest quick button (space %), else 2M.
      const pk = chance(ai, L.space) && ['5M', '2M', '5L', '2L', '5H', '2H'].map((id) => moves[id]).filter((mv) => mv && mv.startup <= 13)
        .sort((a, b) => reachOf(set.id, b) - reachOf(set.id, a))[0];
      return run(ai, pk ? press(pk.input.stance === 'crouch' ? 2 : 5, pk.input.btn) : press(2, 'M'));
    }
    ai.hold = P(6); return ai.hold;
  }
  // Close: guard for a beat (by Block %), poke, throw a blocker. A foe with a standing
  // overhead normal (the Shoggoth's eye-spike) gets a less crouch-heavy guess.
  const lowBias = overheadNormal(foeGod) ? 45 : 65;
  ai.hold = null;
  const threat = !['hitstun', 'blockstun', 'knockdown', 'getup', 'juggle', 'thrown'].includes(foeAct);
  const pressure = threat && seen.fr - (ai.foeAtk || -999) < 90;
  if (threat && r < (pressure ? min(90, L.block + 15) : trunc((L.block * 2) / 5))) {
    ai.hold = P((ai.perfectLow && !overheadNormal(foeGod)) || chance(ai, lowBias) ? 1 : 4);
    return ai.hold;
  }
  const r2 = int(ai, 100);
  // After this attack, guard (rather than stand idle) while the decision cools down.
  ai.hold = threat && chance(ai, L.block) ? P(chance(ai, lowBias) ? 1 : 4) : null;
  const grabR = roles.grab && moves[roles.grab] ? 76 + trunc((moves[roles.grab].grab.reach / C.FP) * 0.9) : 0;
  const throwR = 70 + (set.throwReach || 30);
  if (grabR && dist < grabR && dist >= throwR && r2 < (roles.plan === 'grappler' ? 24 : 14) && ai.level >= 4 && ['idle', 'crouch', 'guard', 'walk'].includes(foeAct)) {
    return run(ai, spc(roles.grab));
  }
  if (dist < throwR && r2 < 22 && ['idle', 'crouch', 'guard', 'blockstun', 'walk'].includes(foeAct)) {
    if (ai.level >= 4 && roles.grab && moves[roles.grab] && chance(ai, 35)) return run(ai, spc(roles.grab));
    return run(ai, press(6, 'THROW'));
  }
  // High/low mix-ups (levels 5+): an overhead against a crouching guard, a low otherwise.
  if (L.mix && chance(ai, L.mix)) {
    if (foe.bl || foeAct === 'crouch') return run(ai, press(5, 'H'));
    return run(ai, press(2, chance(ai, 60) ? 'L' : 'H'));
  }
  let pk;
  if (r2 < 45) pk = [chance(ai, 50) ? 2 : 5, 'L'];
  else if (r2 < 62) pk = [chance(ai, 50) ? 2 : 5, 'M'];
  else if (r2 < 70) pk = [2, 'H'];
  else if (r2 < 76) pk = [5, 'H'];
  else if (r2 < 82 && ai.level >= 3) return run(ai, [P(4, [], 1), P(5, [], 1), P(4, [], 1), P(5, [], 4)]);
  else pk = [5, 'E'];
  // Spacing (space %): a poke that would whiff is swapped for one that reaches,
  // or a step in when nothing does.
  if (chance(ai, L.space)) {
    const reaches = ([d, b]) => { const mv = moves[set.normals[d === 2 ? 'crouch' : 'stand'][b]]; return mv && dist <= reachOf(set.id, mv) - myF + 76 + 10 + foeOff; };
    if (!reaches(pk)) {
      const alt = [[2, 'L'], [5, 'L'], [2, 'M'], [5, 'M'], [5, 'H'], [2, 'H'], [5, 'E']].filter(reaches);
      if (!alt.length) return run(ai, [P(6, [], 6 + int(ai, 8))]);
      pk = alt[int(ai, min(alt.length, 3))];
    }
    // Safe pokes (safe %): against a foe who guards, a button that is safe on block.
    if (L.safe && foeAct !== 'hitstun' && chance(ai, L.safe)) {
      const mvOf = ([d, b]) => moves[set.normals[d === 2 ? 'crouch' : 'stand'][b]];
      const adv = (mv) => mv.blockstun - mv.recovery - mv.active + 1;
      const cur = mvOf(pk);
      if (cur && adv(cur) < -4) {
        const alt = [[2, 'L'], [5, 'L'], [2, 'M'], [5, 'M'], [5, 'H'], [2, 'H']].filter((x) => { const mv = mvOf(x); return mv && reaches(x) && adv(mv) >= -4; });
        if (alt.length) pk = alt[alt.length - 1];
      }
    }
  }
  return run(ai, pressB(set, pk[0], pk[1]));
}

// Press a button standing (5) or crouching (2), but take the other stance's version when it
// reaches clearly further (a god whose 5M is short uses its 2M: every god's own best button).
function pressB(set, d, btn) {
  if (btn === 'L' || btn === 'M') {
    const a = set.moves[set.normals[d === 2 ? 'crouch' : 'stand'][btn]], b = set.moves[set.normals[d === 2 ? 'stand' : 'crouch'][btn]];
    if (a && b && reachOf(set.id, b) >= reachOf(set.id, a) + 40) d = d === 2 ? 5 : 2;
  }
  return press(d, btn);
}

// The best punish that lands inside a gap of `gapF` frames at distance `d`: the god's
// invulnerable anti-air (the most damage), else its strongest normal that fits, so a
// confirm (followUp) can chain from it.
function punisher(set, gapF, d, myF, horror) {
  const moves = set.moves;
  const fits = (mv) => mv && mv.startup + 1 <= gapF && d <= reachOf(set.id, mv) - myF + 76 + 10;
  // A full meter punishes with the Horror (its 4-frame start fits most gaps).
  if (horror && moves.horror && moves.horror.startup + 1 <= gapF && d <= 150) return [...MOTION.qcf('MAD')];
  const aa = set.ai?.aa && moves[set.ai.aa];
  if (aa && !aa.grab && aa.damage && fits(aa)) return special(aa);
  for (const id of ['5H', '2H', '5M', '2M', '5L', '2L']) {
    const mv = moves[id];
    if (fits(mv)) return press(mv.input.stance === 'crouch' ? 2 : 5, mv.input.btn);
  }
  return null;
}

// May this CPU punish with a full meter's Horror? (Levels 5+: a sure opening is worth it.)
const horrorOK = (L, me) => me.d >= 100 && L.dread >= 3;

// Spend 50 Dread on Madness? Levels 5–6 stop spending once the meter passes 70 (a Horror is
// near); levels 7–8 bank it all for the Horror (balance pass: Horror pace).
const spendMad = (L, me) => me.d >= 50 && L.dread < 5 && !(L.dread >= 3 && me.d >= 60);

function blockIntent(ai, L, guard, key) {
  if (ai.rolls.blockKey !== key) {
    ai.rolls.blockKey = key;
    ai.rolls.block = (guard === 'low' && ai.perfectLow) || (chance(ai, L.block) && !chance(ai, L.mistake / 2));
    ai.rolls.right = chance(ai, L.hl);
  }
  if (!ai.rolls.block) return null; // a late block: carry on as if it wasn't seen
  let low;
  if (guard === 'low') low = ai.rolls.right || ai.perfectLow;
  else if (guard === 'overhead') low = !ai.rolls.right;
  else low = ai.rolls.right ? true : !ai.rolls.right && chance(ai, 50);
  ai.blockD = low ? 1 : 4;
  return P(ai.blockD);
}

function run(ai, plan) {
  ai.plan = plan.map((p) => ({ ...p }));
  const st = ai.plan[0];
  if (--st.n <= 0) ai.plan.shift();
  return st;
}

// What to do after a move connects, by combo depth.
function followUp(s, ai, L, set, me, foeNow, m) {
  const hit = me.ct === 2;
  const depth = ai.comboN || 1;
  const moves = set.moves;
  if (m.kind === 'special') {
    // (A Horror ends a string only while it has dealt ≤ 240: string + Horror stays ≤ 600.)
    if (hit && (ai.strHp ?? foeNow.hp) - foeNow.hp <= 240 && L.dread >= 3 && (L.dread >= 5 || foeNow.hp <= C.HORROR_DAMAGE) && me.d >= 100 && moves.horror && m.cancel.horror) return MOTION.qcf('MAD');
    return null;
  }
  if (m.kind !== 'normal') return null;
  if (L.combo <= 1) return null;
  // Meter cancels (levels 6+: Madness from M/H/E on hit; 7+: Horror).
  if (hit && (ai.strHp ?? foeNow.hp) - foeNow.hp <= 240 && m.cancel.horror && L.dread >= 3 && me.d >= 100 && (foeNow.hp <= C.HORROR_DAMAGE || L.dread >= 5)) return MOTION.qcf('MAD');
  // Madness cancel only from a normal whose hitstun covers Madness's startup.
  if (hit && m.cancel.madness && L.dread >= 4 && spendMad(L, me) && !foeNow.ma && moves.madness && m.hitstun >= moves.madness.startup + 4) return press(5, 'MAD');
  if (L.combo >= 4 && m.cancel.special && (depth >= L.combo - 2 || m.rank >= 3)) {
    // Special ender: on hit the launcher (close) or projectile; on block only the safer projectile.
    const aaE = set.ai?.aa && moves[set.ai.aa];
    if (hit && aaE && !aaE.grab && ai.dist < reachOf(set.id, aaE) - frontOf(set.id) + 38 + 30 + (ai.foeOff || 0) && chance(ai, 60)) return special(aaE);
    // (A projectile ender leaves the capsule minus on hit, so it is not used here.)
  }
  if (depth >= min(L.combo, 4)) return null;
  if (!m.cancel.chain) return null;
  const crouch = m.input.stance === 'crouch';
  const next = { L: 'M', M: 'H', H: 'E' }[m.input.btn];
  if (!next) return null;
  // On block, keep strings short and never end on the unsafe Eldritch normal.
  if (!hit && (depth >= 2 || next === 'E' || chance(ai, 50))) return null;
  return press(crouch && next !== 'E' && next !== 'H' ? 2 : 5, next);
}
