// fight/moves/migo.js: the Mi-Go, Fungus from Yuggoth. Aerial, gadgets, air dash.
// Frame data, poses and strike frames from the clip contract design/clips/migo.md
// (authoritative); schema in moves/capsule.js. Boxes are generated
// (fight/data/migo.boxes.js, tools/repack.py).
//
// Lunges: 5L, 5M, 5E, the throw, Madness and Horror step the front foot ≈45 px
// inside the clip (the sprite carries the step, like the Elder Thing); the
// character's position stays put. The 5H kick only reaches ≈92 px, so it gets a
// 24 px code step-in over its startup (and its box runs a little past the toe),
// which puts it just past 5M's reach.
//
// Sim support (sim.js):
//   Air dash: a double tap in the air, once per jump: the dash clip's skim frames
//     2–3 held, no gravity for `airDash.frames`.
//   Brain Cylinder: the brass cylinder sits at LeftHand on frames 0–3 (renderer) and
//     is released on frame 4 from LeftHand (82, −186) as a lobbed projectile with
//     gravity that bounces twice (L short, M long).
//   Wing-Glide: air-only ↓↘→+H, a diagonal dive led by the right foot; the flutter
//     loop 3–6 runs over the active frames while the game moves it down-forward.
//   Spore Cloud: a field (no hit) spawned on frame 4 at Head + 60 px forward; it
//     drifts ahead and lingers; a foe inside it is slowed (runs at 2/3 speed).
// The Horror finishing sequence is the engine's generic one for now.

import boxes from '../data/migo.boxes.js';

// Thorax and abdomen span ≈ −32…+45 px: half-width ≈40 px, centred ≈ +4.
const PUSH = { stand: [-36, -215, 80, 215], crouch: [-38, -150, 82, 150], air: [-34, -200, 74, 160] };
const hitL = { strength: 'L', damage: 52, chip: 0, hitstun: 17, blockstun: 13, push: 9, dread: 3, guard: 'mid' };
const hitM = { strength: 'M', damage: 78, chip: 0, hitstun: 20, blockstun: 16, push: 12, dread: 4, guard: 'mid' };
const hitH = { strength: 'H', damage: 86, chip: 0, hitstun: 21, blockstun: 16, push: 16, dread: 6, guard: 'mid' };
const hitE = { strength: 'E', damage: 88, chip: 0, hitstun: 24, blockstun: 16, push: 22, dread: 7, guard: 'mid' };
const snd = (s) => ({ start: s === 'L' || s === 'M' ? 'whiff-light' : 'whiff-heavy',
  hit: { L: 'hit-light', M: 'hit-medium', H: 'hit-heavy', E: 'hit-heavy', S: 'hit-heavy' }[s], block: 'block' });
const P = (startup, active, recovery) => ({ startup, active, recovery });

const c = boxes.clips;
// Brain Cylinder: released from LeftHand on special1 frame 4.
const cyl = c.special1.frames[4].pts.LeftHand;
const brain = (btn, vx, vy, recovery) => ({
  kind: 'special', input: { btn, stance: 'stand', motion: 'qcf' }, clip: 'special1', ...P(14, 3, recovery),
  poses: { startup: [0, 1, 2, 3], active: [4], recovery: [5, 6, 7, 8, 9] }, strength: 'S',
  spawn: { at: 14, ent: 'cylinder', x: cyl[0], y: -cyl[1], vx, vy },
  prop: { kind: 'cylinder', until: 14 },
  sound: { start: 'special-migo-1' },
});
// Spore Cloud: Head on special3 frame 4, + 60 px forward.
const head = c.special3.frames[4].pts.Head;
// 5H: the kick's box runs from the generated one a little past the toe.
const k5H = (f) => { const b = c['5H'].frames[f].hit[0]; return [b[0], b[1], 128, b[3]]; };

export default {
  id: 'migo',
  name: 'Mi-Go',
  hp: 1000,
  boxes,
  boxOverrides: { '5H': { 4: { hit: [k5H(4)] }, 5: { hit: [k5H(5)] } } },
  clips: {
    idle: 20, walk: 8, crouch: 4, jump: 8, dash: 6, block: 3, hit: 4, victory: 20,
    '5L': 5, '5M': 7, '5H': 9, '5E': 10, '2L': 5, '2H': 9, jL: 5, jH: 7, throw: 10,
    special1: 10, special2: 10, special3: 10, madness: 12, knockdown: 10, horror: 12, intro: 22,
  },
  // A spindly high-stepping skitter: 3.6 px/f, one walk frame per 11 px.
  walk: { fwd: 4.0, back: 3.4, stride: 11 },
  dash: { frames: 14, dist: 170 },
  backdash: { frames: 18, dist: 120, inv: [1, 8] },
  // The lightest of the cast: a high, floaty jump.
  jump: { squat: 4, vy: 15.5, vxFwd: 4.2, vxBack: 3.6 },
  // Air dash: 18 frames, 150 px flat; air normals from its 6th frame.
  airDash: { frames: 18, dist: 150, attackAfter: 6 },
  pushbox: PUSH,
  throwReach: 30,
  madness: { angles: [270] },

  ents: {
    // Brain Cylinder (the claygen `cylinder` prop, 120 px): lobbed, bounces twice.
    cylinder: { life: 240, projectile: true, gravity: 0.45, bounce: 60, bounces: 2, strength: 'S', damage: 55, chip: 6,
      hitstun: 18, blockstun: 14, push: 14, dread: 5, guard: 'mid', sound: { hit: 'projectile-hit', block: 'block' } },
    // Spore Cloud: a lingering puff (code); no hit, slows a foe inside it.
    spores: { life: 140, field: { slow: 20 }, projectile: false, strength: 'S', damage: 0 },
  },

  moves: {
    // ── standing normals (the sprite carries the lunges) ──
    '5L': { kind: 'normal', input: { btn: 'L', stance: 'stand' }, clip: '5L', ...P(5, 3, 9),
      poses: { startup: [0, 1], active: [2], recovery: [3, 4] }, ...hitL,
      motion: [{ at: 0, vx: 4 }, { at: 5, vx: 0 }], sound: snd('L') },
    '5M': { kind: 'normal', input: { btn: 'M', stance: 'stand' }, clip: '5M', ...P(8, 4, 14),
      poses: { startup: [0, 1, 2], active: [3], recovery: [4, 5, 6] }, ...hitM,
      motion: [{ at: 0, vx: 3.5 }, { at: 8, vx: 0 }], sound: snd('M') },
    // 5H: the thrust kick, with a 24 px code step-in over startup.
    '5H': { kind: 'normal', input: { btn: 'H', stance: 'stand' }, clip: '5H', ...P(13, 4, 20),
      poses: { startup: [0, 1, 2, 3], active: [4, 5], recovery: [6, 7, 8] }, ...hitH,
      motion: [{ at: 0, vx: 24 / 13 }, { at: 13, vx: 0 }], sound: snd('H') },
    // Wild normal: the wing buffet whips over the head: an overhead (with a code smear).
    '5E': { kind: 'normal', input: { btn: 'E', stance: 'stand' }, clip: '5E', ...P(17, 5, 26),
      poses: { startup: [0, 1, 2, 3, 4], active: [5, 6], recovery: [7, 8, 9] }, ...hitE, guard: 'overhead',
      smear: { from: 2, to: 6, pt: 'Strike_E' }, sound: snd('E') },
    // ── crouching normals ──
    '2L': { kind: 'normal', input: { btn: 'L', stance: 'crouch' }, clip: '2L', ...P(5, 3, 9),
      poses: { startup: [0, 1], active: [2], recovery: [3, 4] }, ...hitL, damage: 40, guard: 'low',
      motion: [{ at: 0, vx: 4 }, { at: 5, vx: 0 }], sound: snd('L') },
    '2M': { kind: 'normal', input: { btn: 'M', stance: 'crouch' }, clip: '2L', ...P(8, 4, 14),
      poses: { startup: [0, 1], active: [2], recovery: [3, 4] }, ...hitM, damage: 60, guard: 'low', step: 28,
      motion: [{ at: 0, vx: 3.5 }, { at: 8, vx: 0 }], sound: snd('M') },
    '2H': { kind: 'normal', input: { btn: 'H', stance: 'crouch' }, clip: '2H', ...P(12, 6, 22),
      poses: { startup: [0, 1, 2, 3], active: [4, 5], recovery: [6, 7, 8] }, ...hitH, damage: 84, guard: 'low',
      knockdown: true, launch: { vx: 2, vy: 6 }, cancel: { special: true, horror: true, madness: true }, sound: snd('H') },
    '2E': { kind: 'normal', input: { btn: 'E', stance: 'crouch' }, clip: '5E', ...P(17, 5, 26),
      poses: { startup: [0, 1, 2, 3, 4], active: [5, 6], recovery: [7, 8, 9] }, ...hitE, guard: 'overhead', crouchStart: true,
      smear: { from: 2, to: 6, pt: 'Strike_E' }, sound: snd('E') },
    // ── jumping normals (overheads) ──
    jL: { kind: 'normal', input: { btn: 'L', stance: 'air' }, clip: 'jL', ...P(5, 6, 8), holdToLand: true,
      poses: { startup: [0, 1], active: [2, 3], recovery: [4] }, ...hitL, damage: 36, guard: 'overhead', sound: snd('L') },
    jM: { kind: 'normal', input: { btn: 'M', stance: 'air' }, clip: 'jL', ...P(8, 6, 8), holdToLand: true,
      poses: { startup: [0, 1], active: [2, 3], recovery: [4] }, ...hitM, damage: 54, guard: 'overhead', sound: snd('M') },
    jH: { kind: 'normal', input: { btn: 'H', stance: 'air' }, clip: 'jH', ...P(11, 6, 10), holdToLand: true,
      poses: { startup: [0, 1, 2], active: [3, 4], recovery: [5, 6] }, ...hitH, damage: 78, guard: 'overhead', sound: snd('H') },
    // jE shares jH; a wing-flap float holds frame 0 for 2f.
    jE: { kind: 'normal', input: { btn: 'E', stance: 'air' }, clip: 'jH', ...P(14, 8, 12), holdToLand: true,
      poses: { startup: [0, 0, 0, 1, 1, 2], active: [3, 4], recovery: [5, 6] }, ...hitE, damage: 84, guard: 'overhead', sound: snd('E') },

    // ── throw: grab with the far pincer (2), pull in (3), hoist (4), lift high (5),
    //    swing down (6), slam (7: damage + release), recover; the victim hangs from Strike_M ──
    throw: { kind: 'throw', input: { kind: 'throw' }, clip: 'throw', ...P(3, 2, 20),
      poses: { startup: [0, 1], active: [2], recovery: [2, 1] }, strength: 'T',
      grab: { reach: 30, damage: 115, breakable: true, frames: 42, release: 24, poses: [3, 4, 5, 6, 7, 8, 9], throwVx: 4, dread: 6, hold: 'M' },
      sound: { start: 'whiff-light', hit: 'throw' } },

    // ── specials ──
    // Brain Cylinder (↓↘→ + Light / Medium): lobbed, bounces twice (L short, M long).
    '236L': { ...brain('L', 3.2, 7.5, 22), label: 'Brain Cylinder (short lob)' },
    '236M': { ...brain('M', 5.2, 8.5, 24), label: 'Brain Cylinder (long lob)' },
    // Wing-Glide (in the air ↓↘→ + Heavy): a diagonal dive led by the right foot (overhead).
    'j236H': { kind: 'special', input: { btn: 'H', stance: 'air', motion: 'qcf' }, clip: 'special2', ...P(10, 18, 14), label: 'Wing-Glide (air dive)',
      poses: { startup: [0, 1, 2], active: [3, 4, 5, 6, 7], recovery: [8, 9] }, strength: 'S',
      damage: 70, chip: 7, hitstun: 20, blockstun: 14, push: 16, dread: 6, guard: 'overhead',
      motion: [{ at: 0, vx: 0.5, vy: 1.5 }, { at: 10, vx: 7.5, vy: -5 }, { at: 28, vx: 2, vy: -2 }],
      sound: { start: 'special-migo-2', hit: 'hit-heavy', block: 'block' } },
    // Spore Cloud (↓↙← + Medium): a lingering cloud ahead that slows the foe.
    '214M': { kind: 'special', input: { btn: 'M', stance: 'stand', motion: 'qcb' }, clip: 'special3', ...P(14, 4, 22), label: 'Spore Cloud (slows)',
      poses: { startup: [0, 1, 2, 3], active: [4, 5], recovery: [6, 7, 8, 9] }, strength: 'S',
      spawn: { at: 14, ent: 'spores', x: head[0] + 60, y: -head[1], vx: 0.6 },
      sound: { start: 'special-migo-3' } },

    // ── Madness: Whispers in Darkness (270°) ── both pincers snap at head height (Strike_M).
    madness: { kind: 'madness', input: { kind: 'madness' }, clip: 'madness', ...P(18, 6, 26),
      poses: { startup: [0, 1, 2, 3, 4, 5], active: [6, 7], recovery: [8, 9, 10, 11] }, strength: 'E',
      damage: 50, chip: 0, hitstun: 30, blockstun: 16, push: 30, dread: 0, guard: 'mid', freeze: 12, cost: 50,
      madden: true, fx: { hit: 'static' }, sound: { start: 'madness-cast', hit: 'madness-hit', block: 'block' } },

    // ── Horror: "The Journey to Yuggoth" ── windup 0–4 over the freeze, 5, then the pincer's reach.
    horror: { kind: 'horror', input: { kind: 'horror' }, clip: 'horror', ...P(4, 20, 30),
      freezePoses: [0, 1, 2, 3, 4],
      poses: { startup: [5], active: [6, 7, 8], recovery: [9, 10, 11] }, strength: 'E',
      damage: 350, chip: 35, hitstun: 40, blockstun: 22, push: 40, dread: 0, guard: 'mid', freeze: 36, cost: 100,
      horror: true, knockdown: true, launch: { vx: 3, vy: 10 },
      // The reach-ahead gaze from the far pincer (Strike_M, (147, −114)) out ahead.
      boxes: { 6: { hit: [[40, -260, 360, 240]] }, 7: { hit: [[40, -260, 360, 240]] }, 8: { hit: [[40, -260, 360, 240]] } },
      sound: { start: 'horror-freeze', hit: 'horror-hit', block: 'block' } },
  },

  // CPU roles (ai.js): aerial. No anti-air special: 5M meets jump-ins; air dashes and
  // Wing-Glide from the air, the cylinder from range, the cloud at mid range.
  ai: { aaNormal: 'M', proj: ['236L', '236M'], glide: 'j236H', field: '214M', plan: 'aerial' },
};
