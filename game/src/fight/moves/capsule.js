// fight/moves/capsule.js: the generic "capsule" moveset. It is the reference
// for every god's move file: it holds one of each move type, so every sim
// rule is exercised by the tests before the real gods exist.
//
// ───────────────────────────── MOVE-DATA SCHEMA ─────────────────────────────
// A move file default-exports one object (all lengths in px, times in frames;
// fractional px are rounded to 1/256 px once at load, never in state):
//
// id, name                 god id (file name) and display name
// hp                       max health (1000; a story boss gets 1400 from the mode)
// boxes                    the generated boxes module (fight/data/<god>.boxes.js)
// boxOverrides             hand edits over the generated boxes, per clip, per frame:
//                          { '<clip>': { <frame>: { hurt?: [box…], hit?: [box…] } } }
// clips                    { '<clip>': frameCount } (from the clip contract / atlas);
//                          loops also play on twos (12 fps)
// walk: { fwd, back, stride }      px/frame; stride = px walked per walk-clip frame
// dash: { frames, dist, inv? }     forward dash; backdash: { frames, dist, inv: [from, to] }
// jump: { squat, vy, vxFwd, vxBack, gravity? }  px/frame (vy up), squat frames
// pushbox: { stand, crouch, air }  one box per stance, [x, y, w, h] from the feet
// throwReach               px between pushboxes for the normal throw (default 30)
// madness: { angles: [deg…], every? }  rotation(s) given to the foe; with `every`
//                          (frames) the angle cycles through the list (0.5 s warning)
// ents: { '<name>': entity }   projectiles / minions spawned by moves:
//   { box: [x, y, w, h] around its position, life, hits (times it can hit, default 1),
//     projectile: true (clashes with foe projectiles), gravity?, bounce?,
//     plus a hit block (below) }
// ai: { plan?(obs, me, foe, helpers) }   hook for the god's CPU game plan (later)
//
// moves: { '<id>': move } where a move is:
//   input: { btn: 'L'|'M'|'H'|'E', stance: 'stand'|'crouch'|'air',
//            motion?: 'qcf'|'qcb'|'dp' } — or { kind: 'throw'|'madness'|'horror' }
//   kind: 'normal' | 'special' | 'throw' | 'madness' | 'horror'
//   clip: clip name (shared-clip variants point at another move's clip)
//   startup, active, recovery: frame data (authoritative)
//   poses: { startup: [f…], active: [f…], recovery: [f…] } clip frames spread
//          evenly over each phase (the strike pose shows on the first active frame)
//   strength: 'L'|'M'|'H'|'E'|'S' (hitstop 6/8/11/13/11) — also the chain rank
//   hit block: damage, chip, hitstun, blockstun, push (px), dread (gain on hit, 0..100),
//          guard: 'mid'|'low'|'overhead', launch?: { vx, vy } (px/frame),
//          knockdown?: true, hits?: n (multi-hit, one per active-frame run)
//   motion?: [{ at, vx, vy? }]  velocity keyframes (px/frame, forward +); vy > 0 leaves the ground
//   invuln?: [from, to]  strike invulnerable on move frames from..to (inclusive)
//   grab?: { reach, damage, breakable, frames, knockdown }  throw / command grab
//   spawn?: { at, ent, x, y, vx, vy? }  spawn an entity at move frame `at`
//   freeze?: n          super freeze frames at the start (Madness 12, Horror 36)
//   cost?: n            Dread spent (Madness 50, Horror 100)
//   cancel?: { chain, special, madness, horror }  what this move cancels into
//          (chain/special on hit or block; madness/horror on hit only). Defaults:
//          normals { chain, special, horror } (+ madness for M/H/E), specials { horror }.
//   boxes?: { <clip frame>: { hurt?, hit? } }  per-move override (beats boxOverrides,
//          so shared-clip variants can differ)
//   step?: px           (shared-clip variant) code offset drawn by the renderer
//   sound?: { start?, whiff?, hit?, block? }  sfx names (audio.js; missing files are silent)
//   fx?: { hit?, start? }  renderer hooks (spark kinds, overlays)
//
// Boxes are [x, y, w, h] in px from the feet anchor, facing right, y up negative
// (screen orientation, as the sprite atlas stores offsets).
// ──────────────────────────────────────────────────────────────────────────────

import boxes from '../data/capsule.boxes.js';

const hitL = { strength: 'L', damage: 35, chip: 0, hitstun: 15, blockstun: 11, push: 10, dread: 3, guard: 'mid' };
const hitM = { strength: 'M', damage: 60, chip: 0, hitstun: 18, blockstun: 14, push: 14, dread: 4, guard: 'mid' };
const hitH = { strength: 'H', damage: 90, chip: 0, hitstun: 21, blockstun: 16, push: 18, dread: 6, guard: 'mid' };
const hitE = { strength: 'E', damage: 100, chip: 0, hitstun: 24, blockstun: 16, push: 24, dread: 7, guard: 'mid' };
const snd = (s) => ({ start: s === 'L' || s === 'M' ? 'whiff-light' : 'whiff-heavy',
  hit: { L: 'hit-light', M: 'hit-medium', H: 'hit-heavy', E: 'hit-heavy', S: 'hit-heavy' }[s], block: 'block' });

export default {
  id: 'capsule',
  name: 'Capsule',
  hp: 1000,
  boxes,
  boxOverrides: {},
  clips: {
    idle: 20, walk: 8, crouch: 4, jump: 8, dash: 6, block: 3, hit: 4, victory: 20,
    '5L': 5, '5M': 7, '5H': 9, '5E': 10, '2L': 5, '2H': 9, jL: 5, jH: 7, throw: 10,
    special1: 10, special2: 10, special3: 10, madness: 12, knockdown: 10, horror: 12, intro: 22,
  },
  walk: { fwd: 4, back: 3, stride: 14 },
  dash: { frames: 16, dist: 130 },
  backdash: { frames: 20, dist: 110, inv: [1, 8] },
  jump: { squat: 4, vy: 15.5, vxFwd: 4.2, vxBack: 3.6 },
  pushbox: { stand: [-38, -260, 76, 260], crouch: [-42, -175, 84, 175], air: [-34, -240, 68, 190] },
  throwReach: 30,
  madness: { angles: [180] },

  ents: {
    orb: { box: [-26, -26, 52, 52], life: 160, projectile: true, strength: 'S', damage: 60, chip: 8,
      hitstun: 18, blockstun: 14, push: 22, dread: 5, guard: 'mid', sound: { hit: 'projectile-hit', block: 'block' } },
  },

  moves: {
    // ── standing normals ──
    '5L': { kind: 'normal', input: { btn: 'L', stance: 'stand' }, clip: '5L', startup: 4, active: 3, recovery: 7,
      poses: { startup: [0, 1], active: [2], recovery: [3, 4] }, ...hitL, sound: snd('L') },
    '5M': { kind: 'normal', input: { btn: 'M', stance: 'stand' }, clip: '5M', startup: 8, active: 3, recovery: 14,
      poses: { startup: [0, 1, 2], active: [3], recovery: [4, 5, 6] }, ...hitM, sound: snd('M') },
    '5H': { kind: 'normal', input: { btn: 'H', stance: 'stand' }, clip: '5H', startup: 14, active: 4, recovery: 18,
      poses: { startup: [0, 1, 2, 3], active: [4], recovery: [5, 6, 7, 8] }, ...hitH, guard: 'overhead', sound: snd('H') },
    '5E': { kind: 'normal', input: { btn: 'E', stance: 'stand' }, clip: '5E', startup: 15, active: 4, recovery: 24,
      poses: { startup: [0, 1, 2, 3, 4], active: [5], recovery: [6, 7, 8, 9] }, ...hitE,
      damage: 80, sound: snd('E') },
    // ── crouching normals (2M shares 2L's clip; 2E is 5E from a crouch) ──
    // (The capsule's 5E is its "long poke" kind of wild normal; the launcher is 623M.)
    '2L': { kind: 'normal', input: { btn: 'L', stance: 'crouch' }, clip: '2L', startup: 4, active: 3, recovery: 8,
      poses: { startup: [0, 1], active: [2], recovery: [3, 4] }, ...hitL, damage: 30, guard: 'low', sound: snd('L') },
    '2M': { kind: 'normal', input: { btn: 'M', stance: 'crouch' }, clip: '2L', startup: 8, active: 4, recovery: 13,
      poses: { startup: [0, 1], active: [2, 2], recovery: [3, 4] }, ...hitM, damage: 55, step: 16,
      motion: [{ at: 0, vx: 2 }, { at: 8, vx: 0 }],
      boxes: { 2: { hit: [[52, -84, 92, 48]] } }, sound: snd('M') },
    '2H': { kind: 'normal', input: { btn: 'H', stance: 'crouch' }, clip: '2H', startup: 12, active: 4, recovery: 24,
      poses: { startup: [0, 1, 2, 3], active: [4], recovery: [5, 6, 7, 8] }, ...hitH, damage: 80, guard: 'low',
      knockdown: true, launch: { vx: 2, vy: 6 }, cancel: { special: true, horror: true, madness: true }, sound: snd('H') },
    '2E': { kind: 'normal', input: { btn: 'E', stance: 'crouch' }, clip: '5E', startup: 15, active: 4, recovery: 24,
      poses: { startup: [0, 1, 2, 3, 4], active: [5], recovery: [6, 7, 8, 9] }, ...hitE,
      damage: 80, crouchStart: true, sound: snd('E') },
    // ── jumping normals (jM shares jL's clip, jE shares jH's) — all overheads ──
    jL: { kind: 'normal', input: { btn: 'L', stance: 'air' }, clip: 'jL', startup: 5, active: 6, recovery: 8,
      poses: { startup: [0, 1], active: [2], recovery: [3, 4] }, ...hitL, damage: 40, guard: 'overhead', sound: snd('L') },
    jM: { kind: 'normal', input: { btn: 'M', stance: 'air' }, clip: 'jL', startup: 7, active: 6, recovery: 10,
      poses: { startup: [0, 1], active: [2], recovery: [3, 4] }, ...hitM, damage: 60, guard: 'overhead',
      boxes: { 2: { hit: [[24, -170, 96, 56]] } }, sound: snd('M') },
    jH: { kind: 'normal', input: { btn: 'H', stance: 'air' }, clip: 'jH', startup: 9, active: 6, recovery: 10,
      poses: { startup: [0, 1, 2], active: [3], recovery: [4, 5, 6] }, ...hitH, damage: 85, guard: 'overhead', sound: snd('H') },
    jE: { kind: 'normal', input: { btn: 'E', stance: 'air' }, clip: 'jH', startup: 11, active: 6, recovery: 12,
      poses: { startup: [0, 1, 2], active: [3], recovery: [4, 5, 6] }, ...hitE, damage: 95, guard: 'overhead',
      boxes: { 3: { hit: [[10, -110, 130, 80]] } }, sound: snd('E') },

    // ── throw (L+M or Throw) ──
    throw: { kind: 'throw', input: { kind: 'throw' }, clip: 'throw', startup: 3, active: 2, recovery: 22,
      poses: { startup: [0, 1], active: [2], recovery: [3, 2, 1, 0] }, strength: 'T',
      grab: { reach: 30, damage: 120, breakable: true, frames: 40, poses: [3, 4, 5, 6, 7, 8, 9], throwVx: 4, dread: 6 },
      sound: { start: 'whiff-light', hit: 'throw' } },

    // ── specials ──
    // Projectile: ↓↘→ + Light (slow) / Medium (fast).
    '236L': { kind: 'special', input: { btn: 'L', stance: 'stand', motion: 'qcf' }, clip: 'special1', startup: 13, active: 2, recovery: 28,
      poses: { startup: [0, 1, 2, 3], active: [4], recovery: [5, 6, 7, 8, 9] }, strength: 'S',
      spawn: { at: 13, ent: 'orb', x: 90, y: 170, vx: 6 }, sound: { start: 'special-capsule-1' } },
    '236M': { kind: 'special', input: { btn: 'M', stance: 'stand', motion: 'qcf' }, clip: 'special1', startup: 13, active: 2, recovery: 30,
      poses: { startup: [0, 1, 2, 3], active: [4], recovery: [5, 6, 7, 8, 9] }, strength: 'S',
      spawn: { at: 13, ent: 'orb', x: 90, y: 170, vx: 9.5 }, sound: { start: 'special-capsule-1' } },
    // Command grab: ↓↙← + Heavy. Unbreakable, its own reach.
    '214H': { kind: 'special', input: { btn: 'H', stance: 'stand', motion: 'qcb' }, clip: 'special2', startup: 6, active: 3, recovery: 34,
      poses: { startup: [0, 1, 2], active: [3], recovery: [4, 5, 6, 7, 8, 9] }, strength: 'T',
      grab: { reach: 70, damage: 170, breakable: false, frames: 46, poses: [4, 5, 6, 7, 8, 9], throwVx: 5, dread: 8 },
      motion: [{ at: 0, vx: 3 }, { at: 6, vx: 0 }], sound: { start: 'special-capsule-2', hit: 'throw' } },
    // Anti-air: →↓↘ + Medium. Strike-invulnerable through its rise.
    '623M': { kind: 'special', input: { btn: 'M', stance: 'stand', motion: 'dp' }, clip: 'special3', startup: 4, active: 12, recovery: 26,
      poses: { startup: [0, 1], active: [2, 3, 4], recovery: [5, 6, 7, 8, 9] }, strength: 'S',
      damage: 110, chip: 12, hitstun: 24, blockstun: 18, push: 24, dread: 8, guard: 'mid', knockdown: true,
      launch: { vx: 2, vy: 12 }, invuln: [1, 10], motion: [{ at: 4, vx: 2, vy: 12 }], sound: { start: 'special-capsule-3', hit: 'hit-heavy', block: 'block' } },

    // ── Madness (50 Dread): H+E or the Madness key ──
    madness: { kind: 'madness', input: { kind: 'madness' }, clip: 'madness', startup: 18, active: 4, recovery: 26,
      poses: { startup: [0, 1, 2, 3, 4, 5], active: [6], recovery: [7, 8, 9, 10, 11] }, strength: 'E',
      damage: 50, chip: 0, hitstun: 30, blockstun: 16, push: 30, dread: 0, guard: 'mid', freeze: 12, cost: 50,
      madden: true, sound: { start: 'madness-cast', hit: 'madness-hit', block: 'block' } },

    // ── Horror (100 Dread): ↓↘→ + Madness, or ↓↘→ + H+E ──
    horror: { kind: 'horror', input: { kind: 'horror' }, clip: 'horror', startup: 6, active: 20, recovery: 30,
      poses: { startup: [0, 1, 2, 3], active: [4, 5, 6, 7], recovery: [8, 9, 10, 11] }, strength: 'E',
      damage: 350, chip: 35, hitstun: 40, blockstun: 22, push: 40, dread: 0, guard: 'mid', freeze: 36, cost: 100,
      horror: true, knockdown: true, launch: { vx: 3, vy: 10 },
      boxes: { 4: { hit: [[40, -300, 380, 230]] }, 5: { hit: [[40, -300, 380, 230]] }, 6: { hit: [[40, -300, 380, 230]] }, 7: { hit: [[40, -300, 380, 230]] } },
      sound: { start: 'horror-freeze', hit: 'horror-hit', block: 'block' } },
  },

  ai: { aa: '623M', grab: '214H', proj: ['236L', '236M'] },
};
