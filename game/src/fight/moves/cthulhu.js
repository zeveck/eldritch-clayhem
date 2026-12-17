// fight/moves/cthulhu.js: Cthulhu, Dreamer in R'lyeh. Big grappler: slow walk,
// huge reach, a wing hover. Frame data, poses and strike frames from the clip
// contract design/clips/cthulhu.md (authoritative); schema in moves/capsule.js.
// Boxes are generated (fight/data/cthulhu.boxes.js, tools/repack.py).
//
// TODO-prop: R'lyeh Rising's monolith has a hand box here (and a code-drawn
// placeholder in the renderer) until the claygen monolith prop is rendered.
// The Horror finishing sequence is still the engine's generic one (no
// fight/horror/cthulhu.js timeline yet).

import boxes from '../data/cthulhu.boxes.js';

const PUSH = { stand: [-60, -380, 130, 380], crouch: [-64, -320, 136, 320], air: [-55, -350, 115, 270] };
const hitL = { strength: 'L', damage: 42, chip: 0, hitstun: 15, blockstun: 11, push: 12, dread: 3, guard: 'mid' };
const hitM = { strength: 'M', damage: 72, chip: 0, hitstun: 18, blockstun: 14, push: 16, dread: 4, guard: 'mid' };
const hitH = { strength: 'H', damage: 98, chip: 0, hitstun: 21, blockstun: 16, push: 20, dread: 6, guard: 'mid' };
const hitE = { strength: 'E', damage: 90, chip: 0, hitstun: 24, blockstun: 16, push: 26, dread: 7, guard: 'mid' };
const snd = (s) => ({ start: s === 'L' || s === 'M' ? 'whiff-light' : 'whiff-heavy',
  hit: { L: 'hit-light', M: 'hit-medium', H: 'hit-heavy', E: 'hit-heavy', S: 'hit-heavy' }[s], block: 'block' });
const P = (startup, active, recovery) => ({ startup, active, recovery });

// Dream-Sending's ripple spawns at the midpoint of Strike_M and Strike_H on special3 frame 4.
const s3 = boxes.clips.special3.frames[4].pts;
const ripple = { x: Math.round((s3.M[0] + s3.H[0]) / 2), y: -Math.round((s3.M[1] + s3.H[1]) / 2) };
// Tidal Grasp reaches Strike_L (special1 frame 3) + 20 px, as a gap between pushboxes.
const graspReach = boxes.clips.special1.frames[3].tip[0] + 20 - (PUSH.stand[0] + PUSH.stand[2]);

export default {
  id: 'cthulhu',
  name: 'Cthulhu',
  hp: 1000,
  boxes,
  boxOverrides: {},
  clips: {
    idle: 20, walk: 8, crouch: 4, jump: 8, dash: 6, block: 3, hit: 4, victory: 20,
    '5L': 5, '5M': 7, '5H': 9, '5E': 10, '2L': 5, '2H': 9, jL: 5, jH: 7, throw: 10,
    special1: 10, special2: 10, special3: 10, madness: 12, knockdown: 10, horror: 12, intro: 22,
  },
  // Heavy stomp: 3 px/f, one walk-clip frame per 15 px (12 fps); one cycle = 2 steps.
  walk: { fwd: 3.3, back: 2.7, stride: 15 },
  dash: { frames: 18, dist: 150 },
  backdash: { frames: 22, dist: 100, inv: [1, 8] },
  // Hold up at the peak: a wing hover (jump frame 3 held, flapping 2–3 on twos).
  jump: { squat: 5, vy: 14, vxFwd: 3.6, vxBack: 3.0, hover: 24 },
  pushbox: PUSH,
  throwReach: 50,
  madness: { angles: [180] },

  ents: {
    // Dream-Sending: a slow floating psychic ripple (drawn in code).
    ripple: { life: 220, projectile: true, strength: 'S', damage: 55, chip: 8,
      hitstun: 18, blockstun: 14, push: 22, dread: 5, guard: 'mid', sound: { hit: 'projectile-hit', block: 'block' } },
  },

  moves: {
    // ── standing normals ──
    '5L': { kind: 'normal', input: { btn: 'L', stance: 'stand' }, clip: '5L', ...P(5, 3, 10),
      poses: { startup: [0, 1], active: [2], recovery: [3, 4] }, ...hitL, sound: snd('L') },
    '5M': { kind: 'normal', input: { btn: 'M', stance: 'stand' }, clip: '5M', ...P(9, 3, 15),
      poses: { startup: [0, 1, 2], active: [3], recovery: [4, 5, 6] }, ...hitM, sound: snd('M') },
    '5H': { kind: 'normal', input: { btn: 'H', stance: 'stand' }, clip: '5H', ...P(14, 4, 22),
      poses: { startup: [0, 1, 2, 3], active: [4, 5], recovery: [6, 7, 8] }, ...hitH, sound: snd('H') },
    // Wild normal: the long wing poke (lunge step).
    '5E': { kind: 'normal', input: { btn: 'E', stance: 'stand' }, clip: '5E', ...P(18, 5, 26),
      poses: { startup: [0, 1, 2, 3], active: [4, 5], recovery: [6, 7, 8, 9] }, ...hitE, sound: snd('E') },
    // ── crouching normals ──
    '2L': { kind: 'normal', input: { btn: 'L', stance: 'crouch' }, clip: '2L', ...P(5, 3, 10),
      poses: { startup: [0, 1], active: [2], recovery: [3, 4] }, ...hitL, damage: 34, guard: 'low', sound: snd('L') },
    // 2M shares 2L: the active frame held one frame longer, a 16 px step-in.
    '2M': { kind: 'normal', input: { btn: 'M', stance: 'crouch' }, clip: '2L', ...P(8, 4, 15),
      poses: { startup: [0, 1], active: [2], recovery: [3, 4] }, ...hitM, damage: 58, guard: 'low', step: 16,
      motion: [{ at: 0, vx: 2 }, { at: 8, vx: 0 }], sound: snd('M') },
    '2H': { kind: 'normal', input: { btn: 'H', stance: 'crouch' }, clip: '2H', ...P(13, 4, 24),
      poses: { startup: [0, 1, 2, 3], active: [4, 5], recovery: [6, 7, 8] }, ...hitH, damage: 85, guard: 'low',
      knockdown: true, launch: { vx: 2, vy: 6 }, cancel: { special: true, horror: true, madness: true }, sound: snd('H') },
    // 2E is 5E started from the crouch.
    '2E': { kind: 'normal', input: { btn: 'E', stance: 'crouch' }, clip: '5E', ...P(18, 5, 26),
      poses: { startup: [0, 1, 2, 3], active: [4, 5], recovery: [6, 7, 8, 9] }, ...hitE, crouchStart: true, sound: snd('E') },
    // ── jumping normals (overheads); jL/jH hold their last pose to the landing ──
    jL: { kind: 'normal', input: { btn: 'L', stance: 'air' }, clip: 'jL', ...P(5, 6, 8), holdToLand: true,
      poses: { startup: [0, 1], active: [2, 3], recovery: [4] }, ...hitL, damage: 42, guard: 'overhead', sound: snd('L') },
    jM: { kind: 'normal', input: { btn: 'M', stance: 'air' }, clip: 'jL', ...P(8, 6, 8), holdToLand: true,
      poses: { startup: [0, 1], active: [2, 3], recovery: [4] }, ...hitM, damage: 62, guard: 'overhead', sound: snd('M') },
    jH: { kind: 'normal', input: { btn: 'H', stance: 'air' }, clip: 'jH', ...P(12, 6, 10), holdToLand: true,
      poses: { startup: [0, 1, 2], active: [3, 4], recovery: [5, 6] }, ...hitH, damage: 88, guard: 'overhead', sound: snd('H') },
    // jE shares jH (wing-flap float: frame 0 held 2f longer in the startup spread).
    jE: { kind: 'normal', input: { btn: 'E', stance: 'air' }, clip: 'jH', ...P(14, 8, 12), holdToLand: true,
      poses: { startup: [0, 0, 1, 2], active: [3, 4], recovery: [5, 6] }, ...hitE, damage: 98, guard: 'overhead', sound: snd('E') },

    // ── throw: lift, hoist, wrap, swing, slam (frame 7: damage + release), recover ──
    throw: { kind: 'throw', input: { kind: 'throw' }, clip: 'throw', ...P(3, 2, 20),
      poses: { startup: [0, 1], active: [2], recovery: [2, 1] }, strength: 'T',
      grab: { reach: 50, damage: 130, breakable: true, frames: 42, release: 24, poses: [3, 4, 5, 6, 7, 8, 9], throwVx: 4, dread: 6, hold: 'M' },
      sound: { start: 'whiff-light', hit: 'throw' } },

    // ── specials ──
    // Tidal Grasp (↓↙← + Heavy): command grab, unbreakable; the face tentacles drag the foe in.
    '214H': { kind: 'special', input: { btn: 'H', stance: 'stand', motion: 'qcb' }, clip: 'special1', ...P(8, 4, 32),
      poses: { startup: [0, 1, 2], active: [3, 4], recovery: [5, 9] }, strength: 'T',
      grab: { reach: graspReach, damage: 190, breakable: false, frames: 60, release: 36, poses: [5, 6, 7, 8, 9], throwVx: 5, dread: 8, hold: 'L' },
      sound: { start: 'special-cthulhu-1', hit: 'throw' } },
    // R'lyeh Rising (→↓↘ + Medium): anti-air; the monolith erupts ≈110 px in front on frame 4.
    '623M': { kind: 'special', input: { btn: 'M', stance: 'stand', motion: 'dp' }, clip: 'special2', ...P(12, 6, 28),
      poses: { startup: [0, 1, 2, 3], active: [4, 5], recovery: [6, 7, 8, 9] }, strength: 'S',
      damage: 100, chip: 10, hitstun: 24, blockstun: 18, push: 24, dread: 7, guard: 'mid', knockdown: true,
      launch: { vx: 2, vy: 12 }, invulnAir: [1, 17],
      // TODO-prop: the monolith's box (≈110 px ahead, 90 wide, rising 400 px) until its sprite gives one.
      boxes: { 4: { hit: [[65, -400, 90, 400]] }, 5: { hit: [[65, -400, 90, 400]] } },
      prop: { kind: 'monolith', from: 12, x: 110 },
      sound: { start: 'special-cthulhu-2', hit: 'hit-heavy', block: 'block' } },
    // Dream-Sending (↓↘→ + Light / Medium): a slow floating psychic ripple (code-drawn).
    '236L': { kind: 'special', input: { btn: 'L', stance: 'stand', motion: 'qcf' }, clip: 'special3', ...P(16, 4, 24),
      poses: { startup: [0, 1, 2, 3], active: [4, 5], recovery: [6, 7, 8, 9] }, strength: 'S',
      spawn: { at: 16, ent: 'ripple', x: ripple.x, y: ripple.y, vx: 3.5 }, sound: { start: 'special-cthulhu-3' } },
    '236M': { kind: 'special', input: { btn: 'M', stance: 'stand', motion: 'qcf' }, clip: 'special3', ...P(16, 4, 26),
      poses: { startup: [0, 1, 2, 3], active: [4, 5], recovery: [6, 7, 8, 9] }, strength: 'S',
      spawn: { at: 16, ent: 'ripple', x: ripple.x, y: ripple.y, vx: 6 }, sound: { start: 'special-cthulhu-3' } },

    // ── Madness: Call of the Deep (180°) ──
    madness: { kind: 'madness', input: { kind: 'madness' }, clip: 'madness', ...P(18, 5, 28),
      poses: { startup: [0, 1, 2, 3, 4, 5], active: [6, 7], recovery: [8, 9, 10, 11] }, strength: 'E',
      damage: 50, chip: 0, hitstun: 30, blockstun: 16, push: 30, dread: 0, guard: 'mid', freeze: 12, cost: 50,
      madden: true, fx: { hit: 'caustics' }, sound: { start: 'madness-cast', hit: 'madness-hit', block: 'block' } },

    // ── Horror: "The Stars Are Right" ── windup 0–4 over the 36f freeze, 5, then the gaze reach.
    horror: { kind: 'horror', input: { kind: 'horror' }, clip: 'horror', ...P(4, 20, 30),
      freezePoses: [0, 1, 2, 3, 4],
      poses: { startup: [5], active: [6, 7, 8], recovery: [9, 10, 11] }, strength: 'E',
      damage: 350, chip: 35, hitstun: 40, blockstun: 22, push: 40, dread: 0, guard: 'mid', freeze: 36, cost: 100,
      horror: true, knockdown: true, launch: { vx: 3, vy: 10 },
      // The reach-ahead gaze: from the palm (Strike_H) out ahead of it.
      boxes: { 6: { hit: [[60, -340, 380, 300]] }, 7: { hit: [[60, -340, 380, 300]] }, 8: { hit: [[60, -340, 380, 300]] } },
      sound: { start: 'horror-freeze', hit: 'horror-hit', block: 'block' } },
  },

  // CPU roles (ai.js): which special is the anti-air, the command grab, the projectiles.
  ai: { aa: '623M', grab: '214H', proj: ['236L', '236M'], plan: 'grappler' },
};
