// rules/moves/nyarlathotep.js: Nyarlathotep, the Crawling Chaos. Trickster: fast
// normals, a teleport, a parry, a projectile.
// Frame data, poses and strike frames from the clip contract design/clips/nyarlathotep.md
// (authoritative); schema in moves/capsule.js. Boxes are generated
// (rules/data/nyarlathotep.boxes.js, tools/repack.py). 25 clips: `walkoff` is the
// Horror finisher's beat-4 walk (fight/horror/nyarlathotep.js), not a move.
//
// Sim support (sim.js):
//   Black Pharaoh's Step: `teleport` with a fixed `mode` (L behind the foe, M in
//     front of it, H above it, falling) and `quiet` (no portals: a `step` fx; the
//     renderer fades him out over frames 3–4 and back in over 5, and leaves tinted
//     mirror images). He moves on frame 4; invulnerable 3–5.
//   Thousand Masks: `parry` window over frames 2–4; a hit there (not a throw, not a
//     Horror) is caught and answered by `masks` (the counter: 6f to frame 5, the mask
//     strike, Strike_M). The mask prop sits at LeftHand from frame 1, rides Strike_M
//     on the counter, gone on 7 (renderer).
//   Shining Trapezohedron: the gem floats at RightHand from frame 2; the projectile
//     leaves Strike_L on frame 4; its hit inverts the screen's colours briefly.
//   Madness: 90°, turning another 90° every 3 s.
// No anti-air normal: the CPU steps away from jump-ins (special1).
// "Nyarlathotep unmasked" (Yog-Sothoth's story boss, 1100 HP) is a render look: the
// screens pass it as R.looks[side] = 'unmasked'; the renderer adds the burning eyes.

import boxes from '../data/nyarlathotep.boxes.js';

// The robe spans ≈ −40…+43 px at the shins.
const PUSH = { stand: [-40, -300, 80, 300], crouch: [-42, -225, 84, 225], air: [-38, -280, 76, 210] };
const hitL = { strength: 'L', damage: 42, chip: 0, hitstun: 15, blockstun: 11, push: 12, dread: 3, guard: 'mid' };
const hitM = { strength: 'M', damage: 58, chip: 0, hitstun: 18, blockstun: 14, push: 16, dread: 4, guard: 'mid' };
const hitH = { strength: 'H', damage: 96, chip: 0, hitstun: 21, blockstun: 16, push: 20, dread: 6, guard: 'mid' };
const hitE = { strength: 'E', damage: 50, chip: 0, hitstun: 24, blockstun: 16, push: 22, dread: 7, guard: 'overhead' };
const snd = (s) => ({ start: s === 'L' || s === 'M' ? 'whiff-light' : 'whiff-heavy',
  hit: { L: 'hit-light', M: 'hit-medium', H: 'hit-heavy', E: 'hit-heavy', S: 'hit-heavy' }[s], block: 'block' });
const P = (startup, active, recovery) => ({ startup, active, recovery });

const s3 = boxes.clips.special3.frames[4].pts.L;
// Black Pharaoh's Step: L behind, M in front, H above. He moves at t 14 (frame 4).
const step = (btn, mode, label) => ({
  kind: 'special', input: { btn, stance: 'stand', motion: 'qcb' }, clip: 'special1', ...P(10, 12, 13), label,
  poses: { startup: [0, 1, 2], active: [3, 4, 5], recovery: [6, 7, 8, 9] }, strength: 'S',
  invuln: [10, 21], throwInvuln: true,
  teleport: { open: 14, at: 14, mode, quiet: true, behind: 30, front: 110, above: 230 },
  sound: { start: 'special-nyarlathotep-1' },
});

export default {
  id: 'nyarlathotep',
  name: 'Nyarlathotep',
  hp: 1000,
  boxes,
  boxOverrides: {},
  clips: {
    idle: 20, walk: 8, crouch: 4, jump: 8, dash: 6, block: 3, hit: 4, victory: 20,
    '5L': 5, '5M': 7, '5H': 9, '5E': 10, '2L': 5, '2H': 9, jL: 5, jH: 7, throw: 10,
    special1: 10, special2: 10, special3: 10, madness: 12, knockdown: 10, horror: 12, intro: 22, walkoff: 8,
  },
  // A gliding stalk: one walk cycle (2 steps) ≈ 100 px.
  walk: { fwd: 3.5, back: 3.2, stride: 12 },
  dash: { frames: 16, dist: 160 },
  backdash: { frames: 18, dist: 130, inv: [1, 8] },
  jump: { squat: 4, vy: 15, vxFwd: 4.0, vxBack: 3.6 },
  pushbox: PUSH,
  throwReach: 30,
  // The Crawling Chaos: 90°, turning another 90° every 3 s.
  madness: { angles: [90, 180, 270, 0], every: 180 },

  ents: {
    // The Shining Trapezohedron: a slow gem; its hit inverts the screen (renderer).
    gem: { life: 150, projectile: true, strength: 'S', damage: 64, chip: 6,
      hitstun: 20, blockstun: 14, push: 14, dread: 6, guard: 'mid', fx: 'invert',
      sound: { hit: 'projectile-hit', block: 'block' } },
  },

  moves: {
    // ── standing normals (fast) ──
    '5L': { kind: 'normal', input: { btn: 'L', stance: 'stand' }, clip: '5L', ...P(4, 3, 9),
      poses: { startup: [0, 1], active: [2], recovery: [3, 4] }, ...hitL, sound: snd('L') },
    '5M': { kind: 'normal', input: { btn: 'M', stance: 'stand' }, clip: '5M', ...P(8, 3, 15),
      poses: { startup: [0, 1, 2], active: [3], recovery: [4, 5, 6] }, ...hitM, sound: snd('M') },
    '5H': { kind: 'normal', input: { btn: 'H', stance: 'stand' }, clip: '5H', ...P(12, 4, 20),
      poses: { startup: [0, 1, 2, 3], active: [4, 5], recovery: [6, 7, 8] }, ...hitH, sound: snd('H') },
    // Wild normal: the shadow tendril's overhead long lash.
    '5E': { kind: 'normal', input: { btn: 'E', stance: 'stand' }, clip: '5E', ...P(18, 5, 26),
      poses: { startup: [0, 1, 2, 3], active: [4, 5], recovery: [6, 7, 8, 9] }, ...hitE, sound: snd('E') },
    // ── crouching normals ──
    '2L': { kind: 'normal', input: { btn: 'L', stance: 'crouch' }, clip: '2L', ...P(4, 3, 9),
      poses: { startup: [0, 1], active: [2], recovery: [3, 4] }, ...hitL, damage: 28, guard: 'low', sound: snd('L') },
    '2M': { kind: 'normal', input: { btn: 'M', stance: 'crouch' }, clip: '2L', ...P(7, 4, 14),
      poses: { startup: [0, 1], active: [2], recovery: [3, 4] }, ...hitM, damage: 48, guard: 'low', step: 16,
      motion: [{ at: 0, vx: 16 / 7 }, { at: 7, vx: 0 }], sound: snd('M') },
    '2H': { kind: 'normal', input: { btn: 'H', stance: 'crouch' }, clip: '2H', ...P(12, 4, 22),
      poses: { startup: [0, 1, 2, 3], active: [4, 5], recovery: [6, 7, 8] }, ...hitH, damage: 92, guard: 'low',
      knockdown: true, launch: { vx: 2, vy: 6 }, cancel: { special: true, horror: true, madness: true }, sound: snd('H') },
    '2E': { kind: 'normal', input: { btn: 'E', stance: 'crouch' }, clip: '5E', ...P(18, 5, 26),
      poses: { startup: [0, 1, 2, 3], active: [4, 5], recovery: [6, 7, 8, 9] }, ...hitE, crouchStart: true, sound: snd('E') },
    // ── jumping normals (overheads) ──
    jL: { kind: 'normal', input: { btn: 'L', stance: 'air' }, clip: 'jL', ...P(4, 6, 8), holdToLand: true,
      poses: { startup: [0, 1], active: [2, 3], recovery: [4] }, ...hitL, damage: 34, guard: 'overhead', sound: snd('L') },
    jM: { kind: 'normal', input: { btn: 'M', stance: 'air' }, clip: 'jL', ...P(7, 6, 8), holdToLand: true,
      poses: { startup: [0, 1], active: [2, 3], recovery: [4] }, ...hitM, damage: 52, guard: 'overhead', sound: snd('M') },
    jH: { kind: 'normal', input: { btn: 'H', stance: 'air' }, clip: 'jH', ...P(11, 6, 10), holdToLand: true,
      poses: { startup: [0, 1, 2], active: [3, 4], recovery: [5, 6] }, ...hitH, damage: 78, guard: 'overhead', sound: snd('H') },
    jE: { kind: 'normal', input: { btn: 'E', stance: 'air' }, clip: 'jH', ...P(13, 8, 12), holdToLand: true,
      poses: { startup: [0, 0, 0, 1, 2], active: [3, 4], recovery: [5, 6] }, ...hitE, damage: 84, sound: snd('E') },

    // ── throw: lifted by the throat (3, at Strike_L), hoisted overhead (4–6, at RightHand),
    //    flung down in front (7: damage + release) ──
    throw: { kind: 'throw', input: { kind: 'throw' }, clip: 'throw', ...P(3, 2, 20),
      poses: { startup: [0, 1], active: [2], recovery: [2, 1] }, strength: 'T',
      grab: { reach: 30, damage: 110, breakable: true, frames: 42, release: 24, poses: [3, 4, 5, 6, 7, 8, 9], throwVx: 5, dread: 6,
        hold: { 3: 'L', 4: 'RightHand' } },
      sound: { start: 'whiff-light', hit: 'throw' } },

    // ── specials ──
    // Black Pharaoh's Step (↓↙← + L / M / H): behind / in front / above the foe.
    '214L': step('L', 'behind', "Black Pharaoh's Step (behind)"),
    '214M': step('M', 'front', "Black Pharaoh's Step (in front)"),
    '214H': step('H', 'above', "Black Pharaoh's Step (above)"),
    // Thousand Masks (↓↘→ + Medium): parry frames 2–4 (t 5–24); on a parry, the counter.
    '236M': { kind: 'special', input: { btn: 'M', stance: 'stand', motion: 'qcf' }, clip: 'special2', ...P(5, 20, 22), label: 'Thousand Masks (parry)',
      poses: { startup: [0, 1], active: [2, 3, 4], recovery: [7, 8, 9] }, strength: 'S',
      parry: { from: 5, to: 24, counter: 'masks' },
      sound: { start: 'special-nyarlathotep-2' } },
    // The counter (no input): 6f to the mask strike (frame 5), active 4f, recovery 18.
    masks: { kind: 'special', input: { kind: 'counter' }, clip: 'special2', ...P(6, 4, 18), label: 'Thousand Masks (counter)',
      poses: { startup: [4], active: [5], recovery: [6, 7, 8, 9] }, strength: 'S',
      damage: 96, chip: 9, hitstun: 24, blockstun: 16, push: 24, dread: 7, guard: 'mid', knockdown: true, launch: { vx: 3, vy: 7 },
      invuln: [1, 10], throwInvuln: true,
      sound: { start: 'whiff-heavy', hit: 'hit-heavy', block: 'block' } },
    // Shining Trapezohedron (↓↘→ + Light): the gem, flung from Strike_L on frame 4.
    '236L': { kind: 'special', input: { btn: 'L', stance: 'stand', motion: 'qcf' }, clip: 'special3', ...P(14, 4, 22), label: 'Shining Trapezohedron (projectile)',
      poses: { startup: [0, 1, 2, 3], active: [4, 5], recovery: [6, 7, 8, 9] }, strength: 'S',
      spawn: { at: 14, ent: 'gem', x: s3[0], y: -s3[1], vx: 6 },
      sound: { start: 'special-nyarlathotep-3' } },

    // ── Madness: The Crawling Chaos (90°, +90° every 3 s) ── the tendril spears forward at head height.
    madness: { kind: 'madness', input: { kind: 'madness' }, clip: 'madness', ...P(18, 5, 28),
      poses: { startup: [0, 1, 2, 3, 4, 5], active: [6, 7], recovery: [8, 9, 10, 11] }, strength: 'E',
      damage: 50, chip: 0, hitstun: 30, blockstun: 16, push: 30, dread: 0, guard: 'mid', freeze: 12, cost: 50,
      madden: true, fx: { hit: 'invertflicker' }, sound: { start: 'madness-cast', hit: 'madness-hit', block: 'block' } },

    // ── Horror: "The Haunter of the Dark" ── startup 0–5 = 40f (the freeze over 0–4), then the reach.
    horror: { kind: 'horror', input: { kind: 'horror' }, clip: 'horror', ...P(4, 20, 30),
      freezePoses: [0, 1, 2, 3, 4],
      poses: { startup: [5], active: [6, 7, 8], recovery: [9, 10, 11] }, strength: 'E',
      damage: 350, chip: 35, hitstun: 40, blockstun: 22, push: 40, dread: 0, guard: 'mid', freeze: 36, cost: 100,
      horror: true, knockdown: true, launch: { vx: 3, vy: 10 },
      // The puppeteer's reach (Strike_L, (192, −229)) out ahead.
      boxes: { 6: { hit: [[40, -320, 380, 280]] }, 7: { hit: [[40, -320, 380, 280]] }, 8: { hit: [[40, -320, 380, 280]] } },
      sound: { start: 'horror-freeze', hit: 'horror-hit', block: 'block' } },
  },

  // CPU roles (ai.js): trickster. No anti-air normal: the step (behind) escapes
  // jump-ins; the gem zones; Thousand Masks answers a foe swinging at close range.
  ai: { aaStep: '214L', teleport: '214L', proj: ['236L'], parry: '236M', overhead: '214H', plan: 'trickster' },
};
