// rules/moves/king.js: the King in Yellow. Long range, elegant, cloth whips.
// Frame data, poses and strike frames from the clip contract design/clips/king.md
// (authoritative); schema in moves/capsule.js. Boxes are generated
// (rules/data/king.boxes.js, tools/repack.py).
//
// The robe never steps: lunges slide the whole robe a little inside the clip (the
// sprite carries them). The pushbox is the robe's hem (half-width ≈100 px).
//
// Sim support (sim.js):
//   Tattered Mantle: the stole lashed out flat (Strike_E, the farthest reach,
//     (299, −127)); the H version adds 4f of startup and slides him forward 40 px.
//   The Yellow Sign: a sigil trap placed on the floor ≈180 px ahead on frame 4
//     (`single`: a new sign replaces the old one); it arms, lingers 6 s and springs
//     (a low) when the foe steps on it.
//   Mist of Hali: a field spawned on frame 4 at the midpoint of Strike_L / Strike_M,
//     drifting forward slowly; a foe inside it is slowed.
//   Throw: the victim hangs at RightHand on frame 3, then at the midpoint of the
//     two hands on frames 4–6 (both sleeves wrap the foe), released on frame 7.
// Horror note (for fight/horror/king.js, beat 5): the bow is horror frames 9, 10 (held), 11.
// The Horror finishing sequence is the engine's generic one for now.

import boxes from '../data/king.boxes.js';

// The robe's hem spans ≈ −110…+110 px at the floor.
const PUSH = { stand: [-84, -320, 168, 320], crouch: [-88, -245, 176, 245], air: [-72, -300, 144, 230] }; // balance pass: hem 100 → 84 (the hurtbox sat behind it)
const hitL = { strength: 'L', damage: 46, chip: 0, hitstun: 15, blockstun: 11, push: 12, dread: 3, guard: 'mid' };
const hitM = { strength: 'M', damage: 64, chip: 0, hitstun: 18, blockstun: 14, push: 16, dread: 4, guard: 'mid' };
const hitH = { strength: 'H', damage: 76, chip: 0, hitstun: 21, blockstun: 16, push: 20, dread: 6, guard: 'mid' };
const hitE = { strength: 'E', damage: 60, chip: 0, hitstun: 24, blockstun: 16, push: 26, dread: 7, guard: 'mid' };
const snd = (s) => ({ start: s === 'L' || s === 'M' ? 'whiff-light' : 'whiff-heavy',
  hit: { L: 'hit-light', M: 'hit-medium', H: 'hit-heavy', E: 'hit-heavy', S: 'hit-heavy' }[s], block: 'block' });
const P = (startup, active, recovery) => ({ startup, active, recovery });

// Mist of Hali: the midpoint of Strike_L and Strike_M on special3 frame 4.
const s3 = boxes.clips.special3.frames[4].pts;
const mist = { x: Math.round((s3.L[0] + s3.M[0]) / 2), y: -Math.round((s3.L[1] + s3.M[1]) / 2) };
const mantle = (btn, startup, recovery, extra = {}) => ({
  kind: 'special', input: { btn, stance: 'stand', motion: 'qcf' }, clip: 'special1', ...P(startup, 6, recovery),
  poses: { startup: [0, 1, 2, 3], active: [4, 5], recovery: [6, 7, 8, 9] }, strength: 'S',
  damage: 60, chip: 5, hitstun: 22, blockstun: 16, push: 26, dread: 5, guard: 'mid',
  sound: { start: 'special-king-1', hit: 'hit-heavy', block: 'block' }, ...extra,
});

export default {
  id: 'king',
  name: 'The King in Yellow',
  hp: 1000,
  boxes,
  boxOverrides: {},
  clips: {
    idle: 20, walk: 8, crouch: 4, jump: 8, dash: 6, block: 3, hit: 4, victory: 20,
    '5L': 5, '5M': 7, '5H': 9, '5E': 10, '2L': 5, '2H': 9, jL: 5, jH: 7, throw: 10,
    special1: 10, special2: 10, special3: 10, madness: 12, knockdown: 10, horror: 12, intro: 22,
  },
  // A stately glide: 2.7 px/f, one walk frame per 13 px.
  walk: { fwd: 2.7, back: 2.5, stride: 13 },
  dash: { frames: 18, dist: 130 },
  backdash: { frames: 20, dist: 130, inv: [1, 8] },
  jump: { squat: 5, vy: 14, vxFwd: 3.5, vxBack: 3.1 },
  pushbox: PUSH,
  throwReach: 30,
  madness: { angles: [180] },

  ents: {
    // The Yellow Sign: a floor sigil; arms after 12f, lingers 6 s, springs once (a low pillar of light).
    sign: { life: 360, arm: 12, single: true, projectile: false, strength: 'S', damage: 62, chip: 7,
      hitstun: 22, blockstun: 16, push: 10, dread: 6, guard: 'low', launch: { vx: 0.5, vy: 9 }, knockdown: true,
      sound: { hit: 'trap-yellowsign', block: 'block' } },
    // Mist of Hali: a slow-drifting yellow mist; no hit, slows the foe inside it.
    mist: { life: 210, field: { slow: 20 }, projectile: false, strength: 'S', damage: 0 },
  },

  moves: {
    // ── standing normals (sleeve lashes, a kick under the robe, the mantle) ──
    '5L': { kind: 'normal', input: { btn: 'L', stance: 'stand' }, clip: '5L', ...P(5, 3, 11),
      poses: { startup: [0, 1], active: [2], recovery: [3, 4] }, ...hitL, sound: snd('L') },
    '5M': { kind: 'normal', input: { btn: 'M', stance: 'stand' }, clip: '5M', ...P(9, 3, 16),
      poses: { startup: [0, 1, 2], active: [3], recovery: [4, 5, 6] }, ...hitM,
      motion: [{ at: 0, vx: 3 }, { at: 9, vx: 0 }], sound: snd('M') }, // 27 px glide-in (balance pass)
    '5H': { kind: 'normal', input: { btn: 'H', stance: 'stand' }, clip: '5H', ...P(13, 4, 22),
      poses: { startup: [0, 1, 2, 3], active: [4, 5], recovery: [6, 7, 8] }, ...hitH, sound: snd('H') },
    // Wild normal: the mantle cracks out in front: the longest normal of the cast.
    '5E': { kind: 'normal', input: { btn: 'E', stance: 'stand' }, clip: '5E', ...P(17, 5, 31),
      poses: { startup: [0, 1, 2, 3], active: [4, 5], recovery: [6, 7, 8, 9] }, ...hitE, sound: snd('E') },
    // ── crouching normals ──
    '2L': { kind: 'normal', input: { btn: 'L', stance: 'crouch' }, clip: '2L', ...P(5, 3, 10),
      poses: { startup: [0, 1], active: [2], recovery: [3, 4] }, ...hitL, damage: 40, guard: 'low', sound: snd('L') },
    '2M': { kind: 'normal', input: { btn: 'M', stance: 'crouch' }, clip: '2L', ...P(8, 4, 15),
      poses: { startup: [0, 1], active: [2], recovery: [3, 4] }, ...hitM, damage: 60, guard: 'low', step: 28,
      motion: [{ at: 0, vx: 3.5 }, { at: 8, vx: 0 }], sound: snd('M') },
    '2H': { kind: 'normal', input: { btn: 'H', stance: 'crouch' }, clip: '2H', ...P(13, 4, 24),
      poses: { startup: [0, 1, 2, 3], active: [4, 5], recovery: [6, 7, 8] }, ...hitH, damage: 78, guard: 'low',
      knockdown: true, launch: { vx: 2, vy: 6 }, cancel: { special: true, horror: true, madness: true }, sound: snd('H') },
    '2E': { kind: 'normal', input: { btn: 'E', stance: 'crouch' }, clip: '5E', ...P(17, 5, 31),
      poses: { startup: [0, 1, 2, 3], active: [4, 5], recovery: [6, 7, 8, 9] }, ...hitE, crouchStart: true, sound: snd('E') },
    // ── jumping normals (overheads) ──
    jL: { kind: 'normal', input: { btn: 'L', stance: 'air' }, clip: 'jL', ...P(5, 6, 8), holdToLand: true,
      poses: { startup: [0, 1], active: [2, 3], recovery: [4] }, ...hitL, damage: 36, guard: 'overhead', sound: snd('L') },
    jM: { kind: 'normal', input: { btn: 'M', stance: 'air' }, clip: 'jL', ...P(8, 6, 8), holdToLand: true,
      poses: { startup: [0, 1], active: [2, 3], recovery: [4] }, ...hitM, damage: 54, guard: 'overhead', sound: snd('M') },
    jH: { kind: 'normal', input: { btn: 'H', stance: 'air' }, clip: 'jH', ...P(12, 6, 10), holdToLand: true,
      poses: { startup: [0, 1, 2], active: [3, 4], recovery: [5, 6] }, ...hitH, damage: 80, guard: 'overhead', sound: snd('H') },
    jE: { kind: 'normal', input: { btn: 'E', stance: 'air' }, clip: 'jH', ...P(14, 8, 12), holdToLand: true,
      poses: { startup: [0, 0, 0, 1, 1, 2], active: [3, 4], recovery: [5, 6] }, ...hitE, damage: 86, guard: 'overhead', sound: snd('E') },

    // ── throw: the near sleeve grabs (2), draws the foe in (3, at RightHand), both
    //    sleeves wrap it (4–6, between the hands), the fling (7: damage + release) ──
    throw: { kind: 'throw', input: { kind: 'throw' }, clip: 'throw', ...P(3, 2, 20),
      poses: { startup: [0, 1], active: [2], recovery: [2, 1] }, strength: 'T',
      grab: { reach: 30, damage: 115, breakable: true, frames: 42, release: 24, poses: [3, 4, 5, 6, 7, 8, 9], throwVx: 6, dread: 6,
        hold: { 3: 'RightHand', 4: ['RightHand', 'LeftHand'], 7: 'RightHand' } },
      sound: { start: 'whiff-light', hit: 'throw' } },

    // ── specials ──
    // Tattered Mantle (↓↘→ + Medium / Heavy): the long lash; H starts later and slides 40 px in.
    '236M': { ...mantle('M', 14, 29), label: 'Tattered Mantle (long lash)' },
    '236H': { ...mantle('H', 18, 31, { motion: [{ at: 0, vx: 40 / 18 }, { at: 18, vx: 0 }], damage: 80 }), label: 'Tattered Mantle (slide in)' },
    // The Yellow Sign (↓↙← + Light): a sigil trap on the floor ≈180 px ahead.
    '214L': { kind: 'special', input: { btn: 'L', stance: 'stand', motion: 'qcb' }, clip: 'special2', ...P(14, 2, 24), label: 'The Yellow Sign (trap)',
      poses: { startup: [0, 1, 2, 3], active: [4], recovery: [5, 6, 7, 8, 9] }, strength: 'S',
      spawn: { at: 14, ent: 'sign', x: 180, y: 0, vx: 0 },
      sound: { start: 'special-king-2' } },
    // Mist of Hali (→↓↘ + Medium): a slowing mist exhaled ahead.
    '623M': { kind: 'special', input: { btn: 'M', stance: 'stand', motion: 'dp' }, clip: 'special3', ...P(13, 8, 24), label: 'Mist of Hali (slows)',
      poses: { startup: [0, 1, 2, 3], active: [4, 5], recovery: [6, 7, 8, 9] }, strength: 'S',
      spawn: { at: 13, ent: 'mist', x: mist.x, y: mist.y, vx: 0.8 },
      sound: { start: 'special-king-3' } },

    // ── Madness: Have You Seen the Yellow Sign? (180°) ── the mantle cracks forward at head height.
    madness: { kind: 'madness', input: { kind: 'madness' }, clip: 'madness', ...P(18, 5, 28),
      poses: { startup: [0, 1, 2, 3, 4, 5], active: [6, 7], recovery: [8, 9, 10, 11] }, strength: 'E',
      damage: 50, chip: 0, hitstun: 30, blockstun: 16, push: 30, dread: 0, guard: 'mid', freeze: 12, cost: 50,
      madden: true, fx: { hit: 'yellow' }, sound: { start: 'madness-cast', hit: 'madness-hit', block: 'block' } },

    // ── Horror: "Carcosa" ── windup 0–4 over the freeze, 5, then the near hand's "behold".
    horror: { kind: 'horror', input: { kind: 'horror' }, clip: 'horror', ...P(4, 20, 30),
      freezePoses: [0, 1, 2, 3, 4],
      poses: { startup: [5], active: [6, 7, 8], recovery: [9, 10, 11] }, strength: 'E',
      damage: 350, chip: 35, hitstun: 40, blockstun: 22, push: 40, dread: 0, guard: 'mid', freeze: 36, cost: 100,
      horror: true, knockdown: true, launch: { vx: 3, vy: 10 },
      // The reach-ahead gaze from the open hand (Strike_L, (226, −259)) out ahead.
      boxes: { 6: { hit: [[60, -340, 380, 300]] }, 7: { hit: [[60, -340, 380, 300]] }, 8: { hit: [[60, -340, 380, 300]] } },
      bow: [9, 10, 10, 11],
      sound: { start: 'horror-freeze', hit: 'horror-hit', block: 'block' } },
  },

  // CPU roles (ai.js): long-range zoner. No anti-air special: 5M (head-height lash)
  // meets jump-ins; the mantle and 5E keep the foe at the tip, the Sign and the Mist
  // control the ground.
  ai: { aaNormal: 'M', poke: ['236M', '236H'], trap: '214L', field: '623M', plan: 'zoner' },
};
