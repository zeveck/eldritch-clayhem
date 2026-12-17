// fight/moves/shub.js: Shub-Niggurath, the Black Goat of the Woods. Zoner, set-play.
// Frame data, poses and strike frames from the clip contract design/clips/shub.md
// (authoritative); schema in moves/capsule.js. Boxes are generated
// (fight/data/shub.boxes.js, tools/repack.py; storage scale 0.92: the widest god).
//
// The lean clip set: 169 frames (idle 10 @ 8 fps, victory 8, intro 10: the sim
// holds the intro's last frame). The body is ≈3.3 m long, so the pushbox is
// asymmetric (`asymPush`): ≈160 px in front of the anchor, ≈220 px behind it.
//
// Sim support (sim.js):
//   Dark Young: the minion appears ≈170 px ahead on frame 4 at floor level and
//     stomps forward (its own box), one hit.
//   Thousand Young: a goat kid leaves Strike_H on frame 3 (M: a second on frame 5)
//     and bounces along the floor (gravity + bounce).
//   Root of the Wood: roots erupt on frame 3 under the foe (`atFoe`, clamped to
//     250–600 px ahead); they grow for 10f before they hit.
//   Throw: the victim hangs from Strike_L on frames 1–4, launched on frame 5.
//   5E: the horns ram (4) and hook up (5): a launcher; hitboxes from Strike_E only.
// The Horror finishing sequence is the engine's generic one for now.

import boxes from '../data/shub.boxes.js';

// Face/chest ≈160 px ahead of the anchor, rump ≈220 px behind (contract).
const PUSH = { stand: [-220, -330, 380, 330], crouch: [-220, -300, 378, 300], air: [-180, -300, 320, 220] };
const hitL = { strength: 'L', damage: 44, chip: 0, hitstun: 15, blockstun: 11, push: 12, dread: 3, guard: 'mid' };
const hitM = { strength: 'M', damage: 70, chip: 0, hitstun: 18, blockstun: 14, push: 16, dread: 4, guard: 'mid' };
const hitH = { strength: 'H', damage: 80, chip: 0, hitstun: 21, blockstun: 16, push: 20, dread: 6, guard: 'mid' };
const hitE = { strength: 'E', damage: 92, chip: 0, hitstun: 24, blockstun: 16, push: 22, dread: 7, guard: 'mid' };
const snd = (s) => ({ start: s === 'L' || s === 'M' ? 'whiff-light' : 'whiff-heavy',
  hit: { L: 'hit-light', M: 'hit-medium', H: 'hit-heavy', E: 'hit-heavy', S: 'hit-heavy' }[s], block: 'block' });
const P = (startup, active, recovery) => ({ startup, active, recovery });

const s2 = boxes.clips.special2.frames;
const kid = (fr, at, vx) => ({ at, ent: 'goatkid', x: s2[fr].pts.H[0], y: 0, vx, vy: 5 });
const thousand = (btn, spawn, recovery) => ({
  kind: 'special', input: { btn, stance: 'stand', motion: 'qcf' }, clip: 'special2', ...P(12, 9, recovery),
  poses: { startup: [0, 1, 2], active: [3, 4, 5], recovery: [6, 7] }, strength: 'S', spawn,
  sound: { start: 'special-shub-2' },
});

export default {
  id: 'shub',
  name: 'Shub-Niggurath',
  hp: 1000,
  boxes,
  boxOverrides: {},
  clips: {
    idle: 10, walk: 8, crouch: 4, jump: 8, dash: 5, block: 3, hit: 4, victory: 8,
    '5L': 5, '5M': 7, '5H': 7, '5E': 8, '2L': 5, '2H': 7, jL: 5, jH: 6, throw: 7,
    special1: 8, special2: 8, special3: 8, madness: 9, knockdown: 10, horror: 9, intro: 10,
  },
  // A heavy trot: one walk cycle ≈ 70 px.
  walk: { fwd: 2.6, back: 2.3, stride: 9 },
  dash: { frames: 18, dist: 120 },
  backdash: { frames: 20, dist: 110, inv: [1, 8] },
  jump: { squat: 5, vy: 13.5, vxFwd: 3.2, vxBack: 2.8 },
  pushbox: PUSH,
  asymPush: true,
  throwReach: 40,
  madness: { angles: [180] },

  ents: {
    // Dark Young (prop dark-young, 300 px): a hooved tree-minion that stomps forward, one hit.
    darkyoung: { life: 90, linger: true, projectile: false, strength: 'S', damage: 60, chip: 9,
      hitstun: 22, blockstun: 18, push: 24, dread: 7, guard: 'mid', knockdown: true, launch: { vx: 3, vy: 7 },
      sound: { hit: 'stomp', block: 'block' } },
    // Thousand Young: a goat kid (prop goat-kid, 90 px) bouncing along the floor.
    goatkid: { life: 150, projectile: true, gravity: 0.5, bounce: 100, strength: 'S', damage: 28, chip: 4,
      hitstun: 16, blockstun: 12, push: 10, dread: 4, guard: 'mid', sound: { hit: 'bleat', block: 'block' } },
    // Root of the Wood (prop roots, 250 px): erupts under the foe after 10f of growth.
    roots: { life: 40, arm: 10, linger: true, projectile: false, strength: 'S', damage: 56, chip: 8,
      hitstun: 22, blockstun: 16, push: 8, dread: 7, guard: 'mid', knockdown: true, launch: { vx: 0.5, vy: 10 },
      sound: { hit: 'hit-heavy', block: 'block' } },
  },

  moves: {
    // ── standing normals ──
    '5L': { kind: 'normal', input: { btn: 'L', stance: 'stand' }, clip: '5L', ...P(4, 3, 8),
      poses: { startup: [0, 1], active: [2], recovery: [3, 4] }, ...hitL, sound: snd('L') },
    // 5M: the rearing stomp of the front hooves.
    '5M': { kind: 'normal', input: { btn: 'M', stance: 'stand' }, clip: '5M', ...P(8, 4, 15),
      poses: { startup: [0, 1, 2], active: [3], recovery: [4, 5, 6] }, ...hitM,
      motion: [{ at: 0, vx: 4 }, { at: 8, vx: 0 }], sound: snd('M') }, // 32 px trot-in (balance pass)
    // 5H: the mouth tendrils' big sweep (4 the follow-through).
    '5H': { kind: 'normal', input: { btn: 'H', stance: 'stand' }, clip: '5H', ...P(12, 6, 23),
      poses: { startup: [0, 1, 2], active: [3, 4], recovery: [5, 6] }, ...hitH, damage: 64, blockstun: 14, sound: snd('H') },
    // Wild normal: the horn ram (4) and hook (5): a launcher.
    '5E': { kind: 'normal', input: { btn: 'E', stance: 'stand' }, clip: '5E', ...P(15, 5, 24),
      poses: { startup: [0, 1, 2, 3], active: [4, 5], recovery: [6, 7] }, ...hitE, launch: { vx: 1.5, vy: 10 }, sound: snd('E') },
    // ── crouching normals (from the huddle) ──
    '2L': { kind: 'normal', input: { btn: 'L', stance: 'crouch' }, clip: '2L', ...P(4, 3, 9),
      poses: { startup: [0, 1], active: [2], recovery: [3, 4] }, ...hitL, damage: 40, guard: 'low', sound: snd('L') },
    '2M': { kind: 'normal', input: { btn: 'M', stance: 'crouch' }, clip: '2L', ...P(4, 4, 9),
      poses: { startup: [0, 1], active: [2], recovery: [3, 4] }, ...hitM, damage: 60, guard: 'low', step: 16,
      motion: [{ at: 0, vx: 4 }, { at: 4, vx: 0 }], sound: snd('M') },
    '2H': { kind: 'normal', input: { btn: 'H', stance: 'crouch' }, clip: '2H', ...P(12, 6, 22),
      poses: { startup: [0, 1, 2], active: [3, 4], recovery: [5, 6] }, ...hitH, damage: 80, guard: 'low',
      knockdown: true, launch: { vx: 2, vy: 6 }, cancel: { special: true, horror: true, madness: true }, sound: snd('H') },
    '2E': { kind: 'normal', input: { btn: 'E', stance: 'crouch' }, clip: '5E', ...P(15, 5, 24),
      poses: { startup: [0, 1, 2, 3], active: [4, 5], recovery: [6, 7] }, ...hitE, launch: { vx: 1.5, vy: 10 }, crouchStart: true, sound: snd('E') },
    // ── jumping normals (overheads) ──
    jL: { kind: 'normal', input: { btn: 'L', stance: 'air' }, clip: 'jL', ...P(4, 6, 8), holdToLand: true,
      poses: { startup: [0, 1], active: [2], recovery: [3, 4] }, ...hitL, damage: 38, guard: 'overhead', sound: snd('L') },
    jM: { kind: 'normal', input: { btn: 'M', stance: 'air' }, clip: 'jL', ...P(6, 6, 8), holdToLand: true,
      poses: { startup: [0, 1], active: [2], recovery: [3, 4] }, ...hitM, damage: 56, guard: 'overhead', sound: snd('M') },
    jH: { kind: 'normal', input: { btn: 'H', stance: 'air' }, clip: 'jH', ...P(11, 8, 10), holdToLand: true,
      poses: { startup: [0, 1, 2], active: [3, 4], recovery: [5] }, ...hitH, damage: 82, guard: 'overhead', sound: snd('H') },
    jE: { kind: 'normal', input: { btn: 'E', stance: 'air' }, clip: 'jH', ...P(13, 8, 10), holdToLand: true,
      poses: { startup: [0, 1, 2], active: [3, 4], recovery: [5] }, ...hitE, damage: 88, guard: 'overhead', sound: snd('E') },

    // ── throw (reach 40): the tentacle grabs (1); the victim hangs from Strike_L while it
    //    hauls in (2–3) and the head dips under (4); the horns toss it (5: damage + launch) ──
    throw: { kind: 'throw', input: { kind: 'throw' }, clip: 'throw', ...P(3, 2, 20),
      poses: { startup: [0], active: [1], recovery: [6] }, strength: 'T',
      grab: { reach: 40, damage: 120, breakable: true, frames: 40, release: 24, poses: [2, 3, 4, 5, 6], throwVx: 4, dread: 6, hold: 'L' },
      sound: { start: 'whiff-light', hit: 'throw' } },

    // ── specials ──
    // Dark Young (↓↙← + Heavy): the stomp summons a tree-minion ≈170 px ahead that stomps forward.
    '214H': { kind: 'special', input: { btn: 'H', stance: 'stand', motion: 'qcb' }, clip: 'special1', ...P(16, 6, 24), label: 'Dark Young (minion)',
      poses: { startup: [0, 1, 2, 3], active: [4, 5], recovery: [6, 7] }, strength: 'S',
      spawn: { at: 16, ent: 'darkyoung', x: 170, y: 0, vx: 2.2 },
      sound: { start: 'special-shub-1' } },
    // Thousand Young (↓↘→ + Light / Medium): goat kids bounce across the floor (M: two).
    '236L': { ...thousand('L', [kid(3, 12, 4.5)], 20), label: 'Thousand Young (one kid)' },
    '236M': { ...thousand('M', [kid(3, 12, 5.5), kid(5, 18, 5.5)], 22), label: 'Thousand Young (two kids)' },
    // Root of the Wood (→↓↘ + Medium): roots erupt under the foe, 250–600 px ahead.
    '623M': { kind: 'special', input: { btn: 'M', stance: 'stand', motion: 'dp' }, clip: 'special3', ...P(16, 9, 22), label: 'Root of the Wood (at range)',
      poses: { startup: [0, 1, 2], active: [3, 4, 5], recovery: [6, 7] }, strength: 'S',
      spawn: { at: 16, ent: 'roots', x: 250, y: 0, vx: 0, atFoe: [250, 600] },
      sound: { start: 'special-shub-3' } },

    // ── Madness: Iä! Iä! (180°) ── the bellowing slam, tendrils at full reach (Strike_H).
    madness: { kind: 'madness', input: { kind: 'madness' }, clip: 'madness', ...P(18, 6, 26),
      poses: { startup: [0, 1, 2, 3, 4], active: [5, 6], recovery: [7, 8] }, strength: 'E',
      damage: 50, chip: 0, hitstun: 30, blockstun: 16, push: 30, dread: 0, guard: 'mid', freeze: 12, cost: 50,
      madden: true, fx: { hit: 'greenvignette' }, sound: { start: 'madness-cast', hit: 'madness-hit', block: 'block' } },

    // ── Horror: "The Goat with a Thousand Young" ── windup 0–2 over the freeze, 3–4, then the gaze.
    horror: { kind: 'horror', input: { kind: 'horror' }, clip: 'horror', ...P(20, 20, 30),
      freezePoses: [0, 1, 2],
      poses: { startup: [3, 4], active: [5, 6], recovery: [7, 8] }, strength: 'E',
      damage: 350, chip: 35, hitstun: 40, blockstun: 22, push: 40, dread: 0, guard: 'mid', freeze: 36, cost: 100,
      horror: true, knockdown: true, launch: { vx: 3, vy: 10 },
      // The reach-ahead gaze from the tendrils (Strike_H, (313, −130)) out ahead.
      boxes: { 5: { hit: [[100, -300, 380, 290]] }, 6: { hit: [[100, -300, 380, 290]] } },
      sound: { start: 'horror-freeze', hit: 'horror-hit', block: 'block' } },
  },

  // CPU roles (ai.js): zoner / set-play. No anti-air special: 5H (the tendril sweep
  // up) meets jump-ins; the kids and roots zone, the Dark Young covers an approach.
  ai: { aaNormal: 'H', proj: ['236L', '236M'], minion: '214H', roots: '623M', plan: 'setplay' },
};
