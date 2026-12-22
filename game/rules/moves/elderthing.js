// rules/moves/elderthing.js: the Elder Thing, Old One of the Antarctic.
// Technical, defensive, fan wings. Frame data, poses and strike frames from the
// clip contract design/clips/elderthing.md (authoritative); schema in
// moves/capsule.js. Boxes are generated (rules/data/elderthing.boxes.js,
// tools/repack.py).
//
// Step-ins: 5M (≈29 px), 5E, Madness, Horror, Fan Gust, the throw grab and
// Star-Head Flare step the body in inside the clip. The character's position
// stays fixed through those clips and the sprite carries the step: the hitbox
// comes from the strike tip of the frame, and the pushbox (one constant per
// stance) never jumps. Only 2M (a shared clip) has a code step-in.
//
// Specials with their own sim support (sim.js):
//   Star-Head Flare: the starburst (fx-starburst) spawns at Strike_E on frame 4.
//   Fan Gust: `wind`: a box in front of Strike_M from frame 3 that pushes the foe
//     (on the ground or in the air) for the active frames: no damage, no stun, and
//     it blows away foe projectiles it touches.
//   Shoggoth Whistle: the mini-shoggoth prop appears ≈120 px behind the anchor on
//     frame 4 and slides forward past the Elder Thing for one hit (its own box).
// The Horror finishing sequence is the engine's generic one for now.

import boxes from '../data/elderthing.boxes.js';

const PUSH = { stand: [-60, -300, 120, 300], crouch: [-62, -250, 124, 250], air: [-55, -290, 110, 230] };
const hitL = { strength: 'L', damage: 44, chip: 0, hitstun: 17, blockstun: 13, push: 10, dread: 3, guard: 'mid' };
const hitM = { strength: 'M', damage: 76, chip: 0, hitstun: 20, blockstun: 16, push: 13, dread: 4, guard: 'mid' };
const hitH = { strength: 'H', damage: 98, chip: 0, hitstun: 23, blockstun: 18, push: 17, dread: 6, guard: 'mid' };
const hitE = { strength: 'E', damage: 104, chip: 0, hitstun: 25, blockstun: 18, push: 20, dread: 7, guard: 'mid' };
const snd = (s) => ({ start: s === 'L' || s === 'M' ? 'whiff-light' : 'whiff-heavy',
  hit: { L: 'hit-light', M: 'hit-medium', H: 'hit-heavy', E: 'hit-heavy', S: 'hit-heavy' }[s], block: 'block' });
const P = (startup, active, recovery) => ({ startup, active, recovery });

// Star-Head Flare spawns at Strike_E on special1 frame 4; Fan Gust's wind starts at Strike_M (special2 frame 3).
const flare = boxes.clips.special1.frames[4].pts.E;
const gust = boxes.clips.special2.frames[3].pts.M;
const starHead = (btn, vx, recovery) => ({
  kind: 'special', input: { btn, stance: 'stand', motion: 'qcf' }, clip: 'special1', ...P(14, 4, recovery),
  poses: { startup: [0, 1, 2, 3], active: [4, 5], recovery: [6, 7, 8, 9] }, strength: 'S',
  spawn: { at: 14, ent: 'starburst', x: flare[0], y: -flare[1], vx }, sound: { start: 'special-elderthing-1' },
});

export default {
  id: 'elderthing',
  name: 'Elder Thing',
  hp: 1000,
  boxes,
  boxOverrides: {},
  clips: {
    idle: 20, walk: 8, crouch: 4, jump: 8, dash: 6, block: 3, hit: 4, victory: 20,
    '5L': 5, '5M': 7, '5H': 9, '5E': 10, '2L': 5, '2H': 9, jL: 5, jH: 7, throw: 10,
    special1: 10, special2: 10, special3: 10, madness: 12, knockdown: 10, horror: 12, intro: 22,
  },
  // A starfish shuffle: 2.6 px/f, one walk-clip frame per 13 px (on twos; one cycle ≈ 104 px).
  walk: { fwd: 3.8, back: 3.0, stride: 13 },
  dash: { frames: 15, dist: 170 },
  backdash: { frames: 20, dist: 110, inv: [1, 8] },
  jump: { squat: 5, vy: 14, vxFwd: 3.5, vxBack: 3.0 },
  pushbox: PUSH,
  throwReach: 30,
  madness: { angles: [90] },

  ents: {
    // Star-Head Flare: the five-pointed burst (FX starburst drawn 100 px; box × 0.8).
    starburst: { life: 200, projectile: true, strength: 'S', damage: 70, chip: 8,
      hitstun: 18, blockstun: 14, push: 20, dread: 5, guard: 'mid', sound: { hit: 'projectile-hit', block: 'block' } },
    // Shoggoth Whistle: the mini-shoggoth slides in from behind for one hit (a low).
    minishog: { life: 130, projectile: false, strength: 'S', damage: 80, chip: 8,
      hitstun: 20, blockstun: 16, push: 22, dread: 6, guard: 'low', knockdown: true, launch: { vx: 2, vy: 6 },
      sound: { hit: 'hit-heavy', block: 'block' } },
  },

  moves: {
    // ── standing normals ──
    '5L': { kind: 'normal', input: { btn: 'L', stance: 'stand' }, clip: '5L', ...P(4, 3, 8),
      poses: { startup: [0, 1], active: [2], recovery: [3, 4] }, ...hitL, sound: snd('L') },
    // 5M: the fan wing swings round edge-first; the sprite carries the ≈29 px step-in,
    // plus a 28 px code lurch over startup (balance pass: the barrel's pokes were short).
    '5M': { kind: 'normal', input: { btn: 'M', stance: 'stand' }, clip: '5M', ...P(8, 4, 14),
      poses: { startup: [0, 1, 2], active: [3], recovery: [4, 5, 6] }, ...hitM,
      motion: [{ at: 0, vx: 3.5 }, { at: 8, vx: 0 }], sound: snd('M') },
    // 5H: the base stomp; the barrel lurches 30 px forward over startup (code step-in, balance pass).
    '5H': { kind: 'normal', input: { btn: 'H', stance: 'stand' }, clip: '5H', ...P(13, 5, 20),
      poses: { startup: [0, 1, 2, 3], active: [4], recovery: [5, 6, 7, 8] }, ...hitH,
      motion: [{ at: 0, vx: 30 / 13 }, { at: 13, vx: 0 }], sound: snd('H') },
    // Wild normal: the star-head pitches over: an overhead headbutt.
    '5E': { kind: 'normal', input: { btn: 'E', stance: 'stand' }, clip: '5E', ...P(17, 4, 24),
      poses: { startup: [0, 1, 2, 3, 4], active: [5], recovery: [6, 7, 8, 9] }, ...hitE, guard: 'overhead', sound: snd('E') },
    // ── crouching normals ──
    '2L': { kind: 'normal', input: { btn: 'L', stance: 'crouch' }, clip: '2L', ...P(4, 3, 9),
      poses: { startup: [0, 1], active: [2], recovery: [3, 4] }, ...hitL, damage: 36, guard: 'low', sound: snd('L') },
    // 2M shares 2L: the active frame held one frame longer, a 16 px code step-in.
    '2M': { kind: 'normal', input: { btn: 'M', stance: 'crouch' }, clip: '2L', ...P(7, 4, 13),
      poses: { startup: [0, 1], active: [2], recovery: [3, 4] }, ...hitM, damage: 62, guard: 'low', step: 16,
      motion: [{ at: 0, vx: 2.3 }, { at: 7, vx: 0 }], sound: snd('M') },
    // 2H: the front base arm sweeps along the floor, knockdown.
    '2H': { kind: 'normal', input: { btn: 'H', stance: 'crouch' }, clip: '2H', ...P(12, 6, 22),
      poses: { startup: [0, 1, 2, 3], active: [4, 5], recovery: [6, 7, 8] }, ...hitH, damage: 94, guard: 'low',
      knockdown: true, launch: { vx: 2, vy: 6 }, cancel: { special: true, horror: true, madness: true }, sound: snd('H') },
    // 2E is 5E started from the crouch (still the overhead headbutt).
    '2E': { kind: 'normal', input: { btn: 'E', stance: 'crouch' }, clip: '5E', ...P(17, 4, 24),
      poses: { startup: [0, 1, 2, 3, 4], active: [5], recovery: [6, 7, 8, 9] }, ...hitE, guard: 'overhead', crouchStart: true, sound: snd('E') },
    // ── jumping normals (overheads); they hold their last pose to the landing ──
    jL: { kind: 'normal', input: { btn: 'L', stance: 'air' }, clip: 'jL', ...P(4, 6, 8), holdToLand: true,
      poses: { startup: [0, 1], active: [2], recovery: [3, 4] }, ...hitL, damage: 38, guard: 'overhead', sound: snd('L') },
    jM: { kind: 'normal', input: { btn: 'M', stance: 'air' }, clip: 'jL', ...P(7, 6, 8), holdToLand: true,
      poses: { startup: [0, 1], active: [2], recovery: [3, 4] }, ...hitM, damage: 56, guard: 'overhead', sound: snd('M') },
    jH: { kind: 'normal', input: { btn: 'H', stance: 'air' }, clip: 'jH', ...P(11, 8, 10), holdToLand: true,
      poses: { startup: [0, 1, 2], active: [3, 4], recovery: [5, 6] }, ...hitH, damage: 84, guard: 'overhead', sound: snd('H') },
    // jE shares jH (striker H: the starfish base stamps down).
    jE: { kind: 'normal', input: { btn: 'E', stance: 'air' }, clip: 'jH', ...P(13, 8, 10), holdToLand: true,
      poses: { startup: [0, 1, 2], active: [3, 4], recovery: [5, 6] }, ...hitE, damage: 90, guard: 'overhead', sound: snd('E') },

    // ── throw: grab with the front tendrils (1), pull in, lift (the victim hangs from
    //    Strike_L), hoist, wings beat, swing round, fling (8: damage + release), settle ──
    throw: { kind: 'throw', input: { kind: 'throw' }, clip: 'throw', ...P(3, 2, 20),
      poses: { startup: [0], active: [1], recovery: [9] }, strength: 'T',
      grab: { reach: 30, damage: 120, breakable: true, frames: 42, release: 32, poses: [2, 3, 4, 5, 6, 7, 8, 9], throwVx: 5, dread: 6, hold: 'L' },
      sound: { start: 'whiff-light', hit: 'throw' } },

    // ── specials ──
    // Star-Head Flare (↓↘→ + Light / Medium): the five-pointed burst (L slow, M fast).
    '236L': { ...starHead('L', 4, 23), label: 'Star-Head Flare (slow)' },
    '236M': { ...starHead('M', 7, 25), label: 'Star-Head Flare (fast)' },
    // Fan Gust (↓↙← + Medium): a wind box, no damage, big pushback.
    '214M': { kind: 'special', input: { btn: 'M', stance: 'stand', motion: 'qcb' }, clip: 'special2', ...P(10, 9, 20), label: 'Fan Gust (wind push)',
      poses: { startup: [0, 1, 2], active: [3, 4, 5], recovery: [6, 7, 8, 9] }, strength: 'S',
      wind: { box: [gust[0] - 10, -270, 270, 270], push: 12 },
      sound: { start: 'special-elderthing-2' } },
    // Shoggoth Whistle (→↓↘ + Heavy): the mini-shoggoth appears ≈120 px behind on frame 4 and slides in.
    '623H': { kind: 'special', input: { btn: 'H', stance: 'stand', motion: 'dp' }, clip: 'special3', ...P(16, 6, 24), label: 'Shoggoth Whistle (minion, low)',
      poses: { startup: [0, 1, 2, 3], active: [4, 5], recovery: [6, 7, 8, 9] }, strength: 'S',
      spawn: { at: 16, ent: 'minishog', x: -120, y: 0, vx: 6 },
      sound: { start: 'special-elderthing-3' } },

    // ── Madness: "The Nameless City" (90°) ── the star-head lunges (Strike_E).
    madness: { kind: 'madness', input: { kind: 'madness' }, clip: 'madness', ...P(18, 6, 24),
      poses: { startup: [0, 1, 2, 3, 4], active: [5, 6], recovery: [7, 8, 9, 10, 11] }, strength: 'E',
      damage: 50, chip: 0, hitstun: 30, blockstun: 16, push: 30, dread: 0, guard: 'mid', freeze: 12, cost: 50,
      madden: true, fx: { hit: 'frost' }, sound: { start: 'madness-cast', hit: 'madness-hit', block: 'block' } },

    // ── Horror: "Frozen Aeons" ── windup 0–2 over the freeze, 3–4, then the calipers' gaze.
    horror: { kind: 'horror', input: { kind: 'horror' }, clip: 'horror', ...P(20, 20, 30),
      freezePoses: [0, 1, 2],
      poses: { startup: [3, 4], active: [5, 6, 7], recovery: [8, 9, 10, 11] }, strength: 'E',
      damage: 350, chip: 35, hitstun: 40, blockstun: 22, push: 40, dread: 0, guard: 'mid', freeze: 36, cost: 100,
      horror: true, knockdown: true, launch: { vx: 3, vy: 10 },
      // The reach-ahead gaze: from the near tendril (Strike_L) out ahead at the victim's height.
      boxes: { 5: { hit: [[40, -270, 360, 250]] }, 6: { hit: [[40, -270, 360, 250]] }, 7: { hit: [[40, -270, 360, 250]] } },
      sound: { start: 'horror-freeze', hit: 'horror-hit', block: 'block' } },
  },

  // CPU roles (ai.js): turtles and pokes. No anti-air special: 5L meets jump-ins;
  // Fan Gust clears space (and jump-ins), the Whistle and the Flare zone.
  ai: { aaNormal: 'L', proj: ['236L', '236M'], wind: '214M', minion: '623H', plan: 'turtle' },
};
