// fight/moves/shoggoth.js: the Shoggoth. Fast rushdown, morphing mix-ups.
// Frame data, poses and strike frames from the clip contract
// design/clips/shoggoth.md (authoritative); schema in moves/capsule.js.
// Boxes are generated (fight/data/shoggoth.boxes.js, tools/repack.py).
//
// TODO-prop: Eye Bloom's clay eyes and the Madness eye overlay are code
// placeholders in the renderer until the claygen `clay eye` prop is rendered.
// The Horror finishing sequence is the engine's generic one for now.

import boxes from '../data/shoggoth.boxes.js';

const PUSH = { stand: [-92, -240, 184, 240], crouch: [-100, -190, 200, 190], air: [-70, -230, 140, 180] };
const hitL = { strength: 'L', damage: 32, chip: 0, hitstun: 15, blockstun: 11, push: 10, dread: 3, guard: 'mid' };
const hitM = { strength: 'M', damage: 56, chip: 0, hitstun: 19, blockstun: 15, push: 14, dread: 4, guard: 'mid' };
const hitH = { strength: 'H', damage: 94, chip: 0, hitstun: 21, blockstun: 16, push: 18, dread: 6, guard: 'mid' };
const hitE = { strength: 'E', damage: 90, chip: 0, hitstun: 24, blockstun: 16, push: 22, dread: 7, guard: 'mid' };
const snd = (s) => ({ start: s === 'L' || s === 'M' ? 'whiff-light' : 'whiff-heavy',
  hit: { L: 'hit-light', M: 'hit-medium', H: 'hit-heavy', E: 'hit-heavy', S: 'hit-heavy' }[s], block: 'block' });
const P = (startup, active, recovery) => ({ startup, active, recovery });
const rush = (btn, active, vx, damage) => ({
  kind: 'special', input: { btn, stance: 'stand', motion: 'qcf' }, clip: 'special1', ...P(12, active, 18),
  // Active 3–8 is a rolling loop, repeating every 12 sim frames (seam 8 → 3).
  poses: { startup: [0, 1, 2], active: [3, 4, 5, 6, 7, 8], recovery: [9] }, cycle: { active: 12 }, strength: 'S',
  damage, chip: 10, hitstun: 22, blockstun: btn === 'H' ? 13 : 16, push: 26, dread: 6, guard: 'mid', knockdown: btn === 'H',
  // Stops on contact and bounces back 40 px (balance pass): −2 on block (M), −5 (H).
  recoil: 40,
  launch: btn === 'H' ? { vx: 3, vy: 8 } : undefined,
  // The reach comes from game movement: the mass rolls forward through active.
  motion: [{ at: 12, vx }, { at: 12 + active, vx: 0 }],
  sound: { start: 'special-shoggoth-1', hit: 'hit-heavy', block: 'block' },
});

export default {
  id: 'shoggoth',
  name: 'Shoggoth',
  hp: 1000,
  boxes,
  // Hand edits over the generated boxes (design: tuned by hand). The rush's Strike_H sits
  // inside the wide skirt, so its box is the mass's leading edge; the spike's box is widened
  // forward so it catches jump-ins in front, not only straight overhead.
  boxOverrides: {
    special1: Object.fromEntries([3, 4, 5, 6, 7, 8].map((f) => [f, { hit: [[50, -150, 100, 150]] }])),
    special3: { 3: { hit: [[-10, -330, 150, 210]] }, 4: { hit: [[-10, -340, 150, 220]] } },
  },
  clips: {
    idle: 20, walk: 8, crouch: 4, jump: 8, dash: 6, block: 3, hit: 4, victory: 20,
    '5L': 5, '5M': 7, '5H': 9, '5E': 10, '2L': 5, '2H': 9, jL: 5, jH: 7, throw: 10,
    special1: 10, special2: 10, special3: 10, madness: 12, knockdown: 10, horror: 12, intro: 22,
  },
  // An oozing crawl at 4 px/f; one walk-clip frame per 20 px keeps it on twos (12 fps).
  walk: { fwd: 4.4, back: 3.6, stride: 20 },
  dash: { frames: 13, dist: 180 },
  backdash: { frames: 18, dist: 110, inv: [1, 8] },
  jump: { squat: 4, vy: 15, vxFwd: 4.6, vxBack: 3.8 },
  pushbox: PUSH,
  throwReach: 30,
  madness: { angles: [90] },
  ents: {},

  moves: {
    // ── standing normals ──
    '5L': { kind: 'normal', input: { btn: 'L', stance: 'stand' }, clip: '5L', ...P(4, 3, 8),
      poses: { startup: [0, 1], active: [2], recovery: [3, 4] }, ...hitL, sound: snd('L') },
    '5M': { kind: 'normal', input: { btn: 'M', stance: 'stand' }, clip: '5M', ...P(8, 4, 14),
      poses: { startup: [0, 1, 2], active: [3], recovery: [4, 5, 6] }, ...hitM, sound: snd('M') },
    // 5H: the whole-body slam surges 32 px forward over startup (code step-in, balance pass).
    '5H': { kind: 'normal', input: { btn: 'H', stance: 'stand' }, clip: '5H', ...P(13, 5, 20),
      poses: { startup: [0, 1, 2, 3], active: [4], recovery: [5, 6, 7, 8] }, ...hitH,
      motion: [{ at: 0, vx: 32 / 13 }, { at: 13, vx: 0 }], sound: snd('H') },
    // Wild normal: the eye-spike whips over the top: an overhead, the longest reach.
    '5E': { kind: 'normal', input: { btn: 'E', stance: 'stand' }, clip: '5E', ...P(16, 4, 24),
      poses: { startup: [0, 1, 2, 3, 4], active: [5], recovery: [6, 7, 8, 9] }, ...hitE, damage: 75, guard: 'overhead', sound: snd('E') },
    // ── crouching normals ──
    '2L': { kind: 'normal', input: { btn: 'L', stance: 'crouch' }, clip: '2L', ...P(4, 3, 9),
      poses: { startup: [0, 1], active: [2], recovery: [3, 4] }, ...hitL, damage: 28, guard: 'low', sound: snd('L') },
    // 2M = 2L, active held 1 frame longer, a 16 px step-in.
    '2M': { kind: 'normal', input: { btn: 'M', stance: 'crouch' }, clip: '2L', ...P(4, 4, 9),
      poses: { startup: [0, 1], active: [2], recovery: [3, 4] }, ...hitM, damage: 50, guard: 'low', step: 16,
      motion: [{ at: 0, vx: 4 }, { at: 4, vx: 0 }], sound: snd('M') },
    '2H': { kind: 'normal', input: { btn: 'H', stance: 'crouch' }, clip: '2H', ...P(12, 6, 22),
      poses: { startup: [0, 1, 2, 3], active: [4, 5], recovery: [6, 7, 8] }, ...hitH, damage: 80, guard: 'low',
      knockdown: true, launch: { vx: 2, vy: 6 }, cancel: { special: true, horror: true, madness: true }, sound: snd('H') },
    '2E': { kind: 'normal', input: { btn: 'E', stance: 'crouch' }, clip: '5E', ...P(16, 4, 24),
      poses: { startup: [0, 1, 2, 3, 4], active: [5], recovery: [6, 7, 8, 9] }, ...hitE, guard: 'overhead', crouchStart: true, sound: snd('E') },
    // ── jumping normals (overheads) ──
    jL: { kind: 'normal', input: { btn: 'L', stance: 'air' }, clip: 'jL', ...P(4, 6, 8),
      poses: { startup: [0, 1], active: [2], recovery: [3, 4] }, ...hitL, damage: 38, guard: 'overhead', sound: snd('L') },
    jM: { kind: 'normal', input: { btn: 'M', stance: 'air' }, clip: 'jL', ...P(6, 6, 8),
      poses: { startup: [0, 1], active: [2], recovery: [3, 4] }, ...hitM, damage: 56, guard: 'overhead', sound: snd('M') },
    jH: { kind: 'normal', input: { btn: 'H', stance: 'air' }, clip: 'jH', ...P(11, 8, 10),
      poses: { startup: [0, 1, 2], active: [3, 4], recovery: [5, 6] }, ...hitH, damage: 82, guard: 'overhead', sound: snd('H') },
    jE: { kind: 'normal', input: { btn: 'E', stance: 'air' }, clip: 'jH', ...P(13, 8, 10),
      poses: { startup: [0, 1, 2], active: [3, 4], recovery: [5, 6] }, ...hitE, damage: 92, guard: 'overhead', sound: snd('E') },

    // ── throw: grab (1), pull in, engulf (the victim drawn under), squeeze, spit (8: release), settle ──
    throw: { kind: 'throw', input: { kind: 'throw' }, clip: 'throw', ...P(3, 2, 20),
      poses: { startup: [0], active: [1], recovery: [9] }, strength: 'T',
      grab: { reach: 30, damage: 120, breakable: true, frames: 40, release: 30, poses: [2, 3, 4, 5, 6, 7, 8, 9], throwVx: 5, dread: 6, hold: 'M', engulf: [4, 5, 6, 7] },
      sound: { start: 'whiff-light', hit: 'throw' } },

    // ── specials ──
    // Tekeli-li Rush (↓↘→ + Medium / Heavy): a rolling blob charge (H: faster, longer, knocks down).
    '236M': rush('M', 24, 7, 86),
    '236H': rush('H', 36, 9, 95),
    // Eye Bloom (↓↙← + Light): sprouts clay eyes that absorb the next hit, up to 4 s.
    '214L': { kind: 'special', input: { btn: 'L', stance: 'stand', motion: 'qcb' }, clip: 'special2', ...P(8, 12, 14),
      poses: { startup: [0, 1, 2], active: [3, 4, 5, 6], recovery: [7, 8, 9] }, strength: 'S',
      armor: { at: 8, frames: 240 }, sound: { start: 'special-shoggoth-2' } },
    // Protoplasm Spike (→↓↘ + Heavy): anti-air, invulnerable to air attacks on frames 1–8.
    '623H': { kind: 'special', input: { btn: 'H', stance: 'stand', motion: 'dp' }, clip: 'special3', ...P(6, 8, 26),
      poses: { startup: [0, 1, 2], active: [3, 4], recovery: [5, 6, 7, 8, 9] }, strength: 'S',
      damage: 100, chip: 10, hitstun: 24, blockstun: 18, push: 22, dread: 8, guard: 'mid', knockdown: true,
      launch: { vx: 2, vy: 11 }, invulnAir: [1, 8], sound: { start: 'special-shoggoth-3', hit: 'hit-heavy', block: 'block' } },

    // ── Madness: "Tekeli-li!" (90°) ──
    madness: { kind: 'madness', input: { kind: 'madness' }, clip: 'madness', ...P(18, 6, 24),
      poses: { startup: [0, 1, 2, 3, 4], active: [5, 6], recovery: [7, 8, 9, 10, 11] }, strength: 'E',
      damage: 50, chip: 0, hitstun: 30, blockstun: 16, push: 30, dread: 0, guard: 'mid', freeze: 12, cost: 50,
      madden: true, fx: { hit: 'eyes' }, sound: { start: 'madness-cast', hit: 'madness-hit', block: 'block' } },

    // ── Horror: "At the Mountains of Madness" ── windup 0–2 over the freeze, 3–4, then the engulf.
    horror: { kind: 'horror', input: { kind: 'horror' }, clip: 'horror', ...P(20, 20, 30),
      freezePoses: [0, 1, 2],
      poses: { startup: [3, 4], active: [5, 6, 7], recovery: [8, 9, 10, 11] }, strength: 'E',
      damage: 350, chip: 35, hitstun: 40, blockstun: 22, push: 40, dread: 0, guard: 'mid', freeze: 36, cost: 100,
      horror: true, knockdown: true, launch: { vx: 3, vy: 10 },
      boxes: { 5: { hit: [[40, -240, 360, 240]] }, 6: { hit: [[40, -240, 360, 240]] }, 7: { hit: [[40, -240, 360, 240]] } },
      sound: { start: 'horror-freeze', hit: 'horror-hit', block: 'block' } },
  },

  ai: { aa: '623H', rush: ['236M', '236H'], armor: '214L', plan: 'rushdown' },
};
