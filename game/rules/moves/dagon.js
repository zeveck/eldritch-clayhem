// rules/moves/dagon.js: Father Dagon, Deep One patriarch. Rushdown brawler with a
// swim-dash. Frame data, poses and strike frames from the clip contract
// design/clips/dagon.md (authoritative); schema in moves/capsule.js. Boxes are
// generated (rules/data/dagon.boxes.js, tools/repack.py).
//
// The tail strikes (5H, 2H, jH) are full spins: the generated hurtboxes follow
// each frame's alpha (narrow on frames 1 and 6, his back on 6), so nothing is
// overridden there. The tail lying behind him at rest is part of the hurtbox.
//
// Specials with their own sim support (sim.js):
//   Innsmouth Surge: the clay wave rises under him on frame 2 (renderer); the sprite
//     carries the ≈19 px ride lift, the game moves him forward over the active
//     frames (motion keys); the punch is Strike_L at H size, one hit.
//   Esoteric Order: three Deep One heads pop from puddles on frame 4 at 120 / 220 /
//     320 px ahead (spawn list): a trap zone that stays up 1.5 s, each head bites once.
//   Shoal Slap: a fish leaves the slapping hand on frames 2, 3, 4 (Strike_L,
//     Strike_M, Strike_L), one every 6f.
//   Throw: the victim hangs from RightHand (overhead on 3–4), the crest headbutt
//     deals the damage on frame 5 (`grab.hitAt`), he hurls the foe on frame 6.
// The Horror finishing sequence is the engine's generic one for now.

import boxes from '../data/dagon.boxes.js';

// Body half-width ≈55 px, centred ≈5 px ahead of the anchor (contract).
const PUSH = { stand: [-50, -300, 110, 300], crouch: [-52, -210, 114, 210], air: [-48, -280, 100, 220] };
const hitL = { strength: 'L', damage: 42, chip: 0, hitstun: 15, blockstun: 11, push: 11, dread: 3, guard: 'mid' };
const hitM = { strength: 'M', damage: 56, chip: 0, hitstun: 18, blockstun: 14, push: 15, dread: 4, guard: 'mid' };
const hitH = { strength: 'H', damage: 72, chip: 0, hitstun: 21, blockstun: 16, push: 19, dread: 6, guard: 'mid' };
const hitE = { strength: 'E', damage: 76, chip: 0, hitstun: 24, blockstun: 16, push: 24, dread: 7, guard: 'mid' };
const snd = (s) => ({ start: s === 'L' || s === 'M' ? 'whiff-light' : 'whiff-heavy',
  hit: { L: 'hit-light', M: 'hit-medium', H: 'hit-heavy', E: 'hit-heavy', S: 'hit-heavy' }[s], block: 'block' });
const P = (startup, active, recovery) => ({ startup, active, recovery });

// Shoal Slap: one fish per slap, from the slapping hand of frames 2 / 3 / 4.
const s3 = boxes.clips.special3.frames;
const fishAt = (fr, k, at) => ({ at, ent: 'fish', x: s3[fr].pts[k][0], y: -s3[fr].pts[k][1], vx: 7.5 });

export default {
  id: 'dagon',
  name: 'Father Dagon',
  hp: 1000,
  boxes,
  boxOverrides: {},
  clips: {
    idle: 20, walk: 8, crouch: 4, jump: 8, dash: 6, block: 3, hit: 4, victory: 20,
    '5L': 5, '5M': 7, '5H': 9, '5E': 10, '2L': 5, '2H': 9, jL: 5, jH: 7, throw: 10,
    special1: 10, special2: 10, special3: 10, madness: 12, knockdown: 10, horror: 12, intro: 22,
  },
  // A stooped frog lope: 3.4 px/f, one walk-clip frame per 15 px (one cycle = 2 steps).
  walk: { fwd: 3.1, back: 2.6, stride: 15 },
  // The swim-dash: long and flat (the rushdown's way in).
  dash: { frames: 16, dist: 175 },
  backdash: { frames: 20, dist: 110, inv: [1, 8] },
  jump: { squat: 4, vy: 14.5, vxFwd: 4.0, vxBack: 3.4 },
  pushbox: PUSH,
  throwReach: 30,
  madness: { angles: [90] },

  ents: {
    // Shoal Slap's fish (the claygen `fish` prop, 60 px; box = its alpha box × 0.8).
    fish: { life: 120, projectile: true, strength: 'S', damage: 28, chip: 3,
      hitstun: 14, blockstun: 10, push: 8, dread: 2, guard: 'mid', sound: { hit: 'projectile-hit', block: 'block' } },
    // Esoteric Order's Deep One heads (prop deep-one-head, 100 px, on a puddle): pop, bite once, sink.
    deepone: { life: 60, arm: 8, projectile: false, strength: 'S', damage: 30, chip: 4,
      hitstun: 18, blockstun: 10, push: 14, dread: 3, guard: 'low',
      sound: { hit: 'honk', block: 'block' } },
  },

  moves: {
    // ── standing normals ──
    '5L': { kind: 'normal', input: { btn: 'L', stance: 'stand' }, clip: '5L', ...P(4, 3, 9),
      poses: { startup: [0, 1], active: [2], recovery: [3, 4] }, ...hitL, sound: snd('L') },
    '5M': { kind: 'normal', input: { btn: 'M', stance: 'stand' }, clip: '5M', ...P(8, 3, 14),
      poses: { startup: [0, 1, 2], active: [3], recovery: [4, 5, 6] }, ...hitM, sound: snd('M') },
    // 5H: the spin; the tail whips round in front at hip height (4), follow-through (5).
    '5H': { kind: 'normal', input: { btn: 'H', stance: 'stand' }, clip: '5H', ...P(13, 4, 25),
      poses: { startup: [0, 1, 2, 3], active: [4, 5], recovery: [6, 7, 8] }, ...hitH, damage: 62, hitstun: 18, sound: snd('H') },
    // Wild normal: the crest headbutt, a long poke (the sprite carries the lunge step).
    '5E': { kind: 'normal', input: { btn: 'E', stance: 'stand' }, clip: '5E', ...P(16, 5, 24),
      poses: { startup: [0, 1, 2, 3], active: [4, 5], recovery: [6, 7, 8, 9] }, ...hitE, sound: snd('E') },
    // ── crouching normals ──
    '2L': { kind: 'normal', input: { btn: 'L', stance: 'crouch' }, clip: '2L', ...P(4, 3, 9),
      poses: { startup: [0, 1], active: [2], recovery: [3, 4] }, ...hitL, damage: 38, guard: 'low', sound: snd('L') },
    // 2M shares 2L: one more active frame held and a 16 px code step-in over startup.
    '2M': { kind: 'normal', input: { btn: 'M', stance: 'crouch' }, clip: '2L', ...P(7, 4, 14),
      poses: { startup: [0, 1], active: [2], recovery: [3, 4] }, ...hitM, damage: 52, guard: 'low', step: 28,
      motion: [{ at: 0, vx: 4 }, { at: 7, vx: 0 }], sound: snd('M') },
    // 2H: the crouched spin; the tail sweeps the floor in front, knockdown.
    '2H': { kind: 'normal', input: { btn: 'H', stance: 'crouch' }, clip: '2H', ...P(12, 4, 24),
      poses: { startup: [0, 1, 2, 3], active: [4, 5], recovery: [6, 7, 8] }, ...hitH, damage: 70, guard: 'low',
      knockdown: true, launch: { vx: 2, vy: 6 }, cancel: { special: true, horror: true, madness: true }, sound: snd('H') },
    // 2E is 5E started from the crouch.
    '2E': { kind: 'normal', input: { btn: 'E', stance: 'crouch' }, clip: '5E', ...P(16, 5, 24),
      poses: { startup: [0, 1, 2, 3], active: [4, 5], recovery: [6, 7, 8, 9] }, ...hitE, crouchStart: true, sound: snd('E') },
    // ── jumping normals (overheads); they hold their last pose to the landing ──
    jL: { kind: 'normal', input: { btn: 'L', stance: 'air' }, clip: 'jL', ...P(5, 6, 8), holdToLand: true,
      poses: { startup: [0, 1], active: [2, 3], recovery: [4] }, ...hitL, damage: 40, guard: 'overhead', sound: snd('L') },
    jM: { kind: 'normal', input: { btn: 'M', stance: 'air' }, clip: 'jL', ...P(7, 6, 8), holdToLand: true,
      poses: { startup: [0, 1], active: [2, 3], recovery: [4] }, ...hitM, damage: 58, guard: 'overhead', sound: snd('M') },
    jH: { kind: 'normal', input: { btn: 'H', stance: 'air' }, clip: 'jH', ...P(11, 6, 10), holdToLand: true,
      poses: { startup: [0, 1, 2], active: [3, 4], recovery: [5, 6] }, ...hitH, damage: 86, guard: 'overhead', sound: snd('H') },
    // jE shares jH; the code holds frame 0 for 2f first.
    jE: { kind: 'normal', input: { btn: 'E', stance: 'air' }, clip: 'jH', ...P(13, 8, 12), holdToLand: true,
      poses: { startup: [0, 0, 0, 1, 1, 2], active: [3, 4], recovery: [5, 6] }, ...hitE, damage: 92, guard: 'overhead', sound: snd('E') },

    // ── throw: grab with the right hand (2), hoist the foe overhead (3–4, hanging from
    //    RightHand), crest headbutt (5: damage), hurl (6: release), follow-through, recover ──
    throw: { kind: 'throw', input: { kind: 'throw' }, clip: 'throw', ...P(3, 2, 20),
      poses: { startup: [0, 1], active: [2], recovery: [1, 0] }, strength: 'T',
      grab: { reach: 30, damage: 125, breakable: true, frames: 42, hitAt: 12, release: 18, poses: [3, 4, 5, 6, 7, 8, 9], throwVx: 6, dread: 6, hold: 'RightHand' },
      sound: { start: 'whiff-light', hit: 'throw' } },

    // ── specials ──
    // Innsmouth Surge (↓↘→ + Heavy): rides the clay wave forward, the right fist driven ahead.
    '236H': { kind: 'special', input: { btn: 'H', stance: 'stand', motion: 'qcf' }, clip: 'special1', ...P(12, 20, 20), label: 'Innsmouth Surge (wave rush)',
      poses: { startup: [0, 1, 2], active: [3, 4, 5, 6, 7], recovery: [8, 9] }, strength: 'S',
      damage: 72, chip: 8, hitstun: 22, blockstun: 16, push: 22, dread: 7, guard: 'mid', knockdown: true, launch: { vx: 3, vy: 7 },
      motion: [{ at: 12, vx: 8.5 }, { at: 30, vx: 2 }, { at: 32, vx: 0 }],
      prop: { kind: 'wave', from: 8 },
      sound: { start: 'special-dagon-1', hit: 'hit-heavy', block: 'block' } },
    // Esoteric Order (↓↙← + Medium): three Deep One heads pop from puddles ahead (a low trap).
    '214M': { kind: 'special', input: { btn: 'M', stance: 'stand', motion: 'qcb' }, clip: 'special2', ...P(14, 6, 24), label: 'Esoteric Order (trap, low)',
      poses: { startup: [0, 1, 2, 3], active: [4, 5], recovery: [6, 7, 8, 9] }, strength: 'S',
      spawn: [120, 220, 320].map((x) => ({ at: 14, ent: 'deepone', x, y: 0, vx: 0 })),
      sound: { start: 'special-dagon-2' } },
    // Shoal Slap (↓↘→ + Light): three fish slapped out, one every 6f.
    '236L': { kind: 'special', input: { btn: 'L', stance: 'stand', motion: 'qcf' }, clip: 'special3', ...P(10, 18, 20), label: 'Shoal Slap (fish flurry)',
      poses: { startup: [0, 1], active: [2, 3, 4], recovery: [5, 6, 7, 8, 9] }, strength: 'S',
      spawn: [fishAt(2, 'L', 10), fishAt(3, 'M', 16), fishAt(4, 'L', 22)],
      sound: { start: 'special-dagon-3' } },

    // ── Madness: The Innsmouth Look (90°) ── the face-first lunging stare (Strike_E).
    madness: { kind: 'madness', input: { kind: 'madness' }, clip: 'madness', ...P(18, 5, 28),
      poses: { startup: [0, 1, 2, 3, 4, 5], active: [6, 7], recovery: [8, 9, 10, 11] }, strength: 'E',
      damage: 50, chip: 0, hitstun: 30, blockstun: 16, push: 30, dread: 0, guard: 'mid', freeze: 12, cost: 50,
      madden: true, fx: { hit: 'fisheye' }, sound: { start: 'madness-cast', hit: 'madness-hit', block: 'block' } },

    // ── Horror: "Y'ha-nthlei" ── windup 0–4 over the 36f freeze, 5, then the far hand's reach.
    horror: { kind: 'horror', input: { kind: 'horror' }, clip: 'horror', ...P(4, 20, 30),
      freezePoses: [0, 1, 2, 3, 4],
      poses: { startup: [5], active: [6, 7, 8], recovery: [9, 10, 11] }, strength: 'E',
      damage: 350, chip: 35, hitstun: 40, blockstun: 22, push: 40, dread: 0, guard: 'mid', freeze: 36, cost: 100,
      horror: true, knockdown: true, launch: { vx: 3, vy: 10 },
      // The reach-ahead gaze: from the far webbed hand (Strike_M, (283, −196)) out ahead.
      boxes: { 6: { hit: [[60, -320, 380, 280]] }, 7: { hit: [[60, -320, 380, 280]] }, 8: { hit: [[60, -320, 380, 280]] } },
      sound: { start: 'horror-freeze', hit: 'horror-hit', block: 'block' } },
  },

  // CPU roles (ai.js): rushdown brawler. No anti-air special: 5L (chest-high jab) meets
  // jump-ins; the Surge closes in, the swim-dash rushes, Esoteric Order lays the trap.
  ai: { aaNormal: 'L', rush: ['236H'], proj: ['236L'], trap: '214M', plan: 'brawler' },
};
