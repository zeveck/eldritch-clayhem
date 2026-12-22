// rules/moves/yogsothoth.js: Yog-Sothoth, the Gate and the Key. Floating
// keep-away with time tricks. Frame data, poses and strike frames from the
// clip contract design/clips/yogsothoth.md (authoritative); schema in
// moves/capsule.js. Boxes are generated (rules/data/yogsothoth.boxes.js,
// tools/repack.py).
//
// It floats but counts as grounded: the anchor is the floor point under the
// bottom of the smoke column, so it blocks, crouches and is thrown like anyone.
// Specials with their own sim support (sim.js):
//   All-in-One: three orb props circle Core from special1 frame 2 (renderer) and
//     fire from Strike_M one after another from frame 4 (spawn list).
//   The Gate: `teleport`: no hitbox; the first portal opens under the anchor on
//     frame 3 (invulnerable 3–5), the god moves to the second portal between
//     frames 5 and 6 (behind the foe; holding back: in front of the foe, at range).
//   The Key: `rewind` on hit only: the victim's position goes back 60 frames
//     (each fighter keeps a 60-frame position ring in state), with a ghost trail.
// The Horror finishing sequence is the engine's generic one for now.

import boxes from '../data/yogsothoth.boxes.js';

const PUSH = { stand: [-80, -330, 170, 330], crouch: [-80, -270, 170, 270], air: [-75, -320, 160, 250] };
const hitL = { strength: 'L', damage: 32, chip: 0, hitstun: 15, blockstun: 11, push: 12, dread: 3, guard: 'mid' };
const hitM = { strength: 'M', damage: 55, chip: 0, hitstun: 18, blockstun: 14, push: 16, dread: 4, guard: 'mid' };
const hitH = { strength: 'H', damage: 80, chip: 0, hitstun: 21, blockstun: 16, push: 20, dread: 6, guard: 'mid' };
const hitE = { strength: 'E', damage: 90, chip: 0, hitstun: 24, blockstun: 16, push: 26, dread: 7, guard: 'mid' };
const snd = (s) => ({ start: s === 'L' || s === 'M' ? 'whiff-light' : 'whiff-heavy',
  hit: { L: 'hit-light', M: 'hit-medium', H: 'hit-heavy', E: 'hit-heavy', S: 'hit-heavy' }[s], block: 'block' });
const P = (startup, active, recovery) => ({ startup, active, recovery });

// Hurtboxes: the alpha bands of a floating ball cluster on a thin smoke column sit far
// inside the measured body (the cluster spans to +90 px at chest height; the column is
// narrow). It counts as grounded, so lows must hit it: on every grounded frame the body
// band reaches the cluster's front and the bottom band covers the column round the
// anchor to the cluster's width.
const AIRBORNE = (clip, i) => ['jL', 'jH'].includes(clip) || (clip === 'jump' && i >= 1 && i <= 5) || clip === 'knockdown';
const hurtOverrides = {};
for (const [clip, c] of Object.entries(boxes.clips)) {
  c.frames.forEach((fr, i) => {
    if (AIRBORNE(clip, i) || fr.hurt.length < 3) return;
    const hurt = fr.hurt.map((b) => b.slice());
    const body = hurt[1], low = hurt[2];
    if (body[0] + body[2] < 105) body[2] = 105 - body[0];
    const x0 = Math.min(low[0], -70), x1 = Math.max(low[0] + low[2], 85);
    hurt[2] = [x0, low[1], x1 - x0, -low[1]];
    (hurtOverrides[clip] ||= {})[i] = { hurt };
  });
}
// Whiff-punishable reach (balance pass): the spheres stay out along the strike for the first
// recovery frames of the long pokes, so a poke that misses can be hit at its tip.
for (const [clip, act, rec] of [['5M', 3, [4, 5]], ['5H', 4, [5, 6]], ['5E', 5, [6, 7]], ['2H', 4, [6, 7]]]) {
  const hb = boxes.clips[clip].frames[act].hit[0];
  for (const i of rec) {
    const o = ((hurtOverrides[clip] ||= {})[i] ||= { hurt: boxes.clips[clip].frames[i].hurt.map((b) => b.slice()) });
    o.hurt.push([hb[0] - 10, hb[1], hb[2] - 20, hb[3]]);
  }
}

// All-in-One fires from Strike_M on special1 frame 4 (the fire pose).
const fire = boxes.clips.special1.frames[4].pts.M;
const orbs = (vx) => [14, 20, 26].map((at) => ({ at, ent: 'orb', x: fire[0], y: -fire[1], vx }));
const allInOne = (btn, vx, recovery) => ({
  kind: 'special', input: { btn, stance: 'stand', motion: 'qcf' }, clip: 'special1', ...P(14, 4, recovery),
  poses: { startup: [0, 1, 2, 3], active: [4, 5], recovery: [6, 7, 8, 9] }, strength: 'S',
  spawn: orbs(vx), orbit: { from: 2, count: 3 }, sound: { start: 'special-yogsothoth-1' },
});

export default {
  id: 'yogsothoth',
  name: 'Yog-Sothoth',
  hp: 1000,
  boxes,
  boxOverrides: hurtOverrides,
  floats: true,
  clips: {
    idle: 20, walk: 8, crouch: 4, jump: 8, dash: 6, block: 3, hit: 4, victory: 20,
    '5L': 5, '5M': 7, '5H': 9, '5E': 10, '2L': 5, '2H': 9, jL: 5, jH: 7, throw: 10,
    special1: 10, special2: 10, special3: 10, madness: 12, knockdown: 10, horror: 12, intro: 22,
  },
  // A slow drift (no feet to slide; the pose runs by distance, 14 px a walk frame ≈ on twos).
  // Slower than the cast's walks: keep-away comes from reach and the Gate, not from outwalking.
  walk: { fwd: 2.4, back: 2.2, stride: 14 },
  dash: { frames: 16, dist: 140 },
  backdash: { frames: 20, dist: 140, inv: [1, 9] },
  jump: { squat: 4, vy: 13.5, vxFwd: 3.6, vxBack: 3.4 },
  pushbox: PUSH,
  throwReach: 30,
  // Beyond the Gate: 90°, then 180°, then 270°, turning every 2 s (0.5 s warning).
  madness: { angles: [90, 180, 270], every: 120 },

  ents: {
    // All-in-One's orbs (the claygen `orb` prop, 60 px; box = its alpha box × 0.8).
    orb: { life: 200, projectile: true, strength: 'S', damage: 32, chip: 4,
      hitstun: 16, blockstun: 12, push: 10, dread: 3, guard: 'mid', sound: { hit: 'projectile-hit', block: 'block' } },
  },

  moves: {
    // ── standing normals ──
    '5L': { kind: 'normal', input: { btn: 'L', stance: 'stand' }, clip: '5L', ...P(4, 3, 8),
      poses: { startup: [0, 1], active: [2], recovery: [3, 4] }, ...hitL, sound: snd('L') },
    // The long, fast mid pokes hit lighter than the cast's (harness: they out-range everyone).
    '5M': { kind: 'normal', input: { btn: 'M', stance: 'stand' }, clip: '5M', ...P(8, 4, 17),
      poses: { startup: [0, 1, 2], active: [3], recovery: [4, 5, 6] }, ...hitM, damage: 38, sound: snd('M') },
    '5H': { kind: 'normal', input: { btn: 'H', stance: 'stand' }, clip: '5H', ...P(13, 5, 23),
      poses: { startup: [0, 1, 2, 3], active: [4], recovery: [5, 6, 7, 8] }, ...hitH, damage: 66, sound: snd('H') },
    // Wild normal: the chain lash, the longest reach of the cast's pokes.
    '5E': { kind: 'normal', input: { btn: 'E', stance: 'stand' }, clip: '5E', ...P(16, 4, 27),
      poses: { startup: [0, 1, 2, 3, 4], active: [5], recovery: [6, 7, 8, 9] }, ...hitE, damage: 62, hitstun: 18, sound: snd('E') },
    // ── crouching normals ──
    '2L': { kind: 'normal', input: { btn: 'L', stance: 'crouch' }, clip: '2L', ...P(4, 3, 9),
      poses: { startup: [0, 1], active: [2], recovery: [3, 4] }, ...hitL, damage: 28, guard: 'low', sound: snd('L') },
    // 2M shares 2L: the active frame held one frame longer, a 16 px code step-in.
    '2M': { kind: 'normal', input: { btn: 'M', stance: 'crouch' }, clip: '2L', ...P(4, 4, 9),
      poses: { startup: [0, 1], active: [2], recovery: [3, 4] }, ...hitM, damage: 48, guard: 'low', step: 16,
      motion: [{ at: 0, vx: 4 }, { at: 4, vx: 0 }], sound: snd('M') },
    // 2H: the chain sweeps low along the floor (Strike_E at H size), knockdown.
    '2H': { kind: 'normal', input: { btn: 'H', stance: 'crouch' }, clip: '2H', ...P(12, 6, 25),
      poses: { startup: [0, 1, 2, 3], active: [4, 5], recovery: [6, 7, 8] }, ...hitH, damage: 64, guard: 'low',
      knockdown: true, launch: { vx: 2, vy: 6 }, cancel: { special: true, horror: true, madness: true }, sound: snd('H') },
    // 2E is 5E started from the huddle.
    '2E': { kind: 'normal', input: { btn: 'E', stance: 'crouch' }, clip: '5E', ...P(16, 4, 27),
      poses: { startup: [0, 1, 2, 3, 4], active: [5], recovery: [6, 7, 8, 9] }, ...hitE, damage: 62, hitstun: 18, crouchStart: true, sound: snd('E') },
    // ── jumping normals (overheads); they hold their last pose to the landing ──
    jL: { kind: 'normal', input: { btn: 'L', stance: 'air' }, clip: 'jL', ...P(4, 6, 8), holdToLand: true,
      poses: { startup: [0, 1], active: [2], recovery: [3, 4] }, ...hitL, damage: 36, guard: 'overhead', sound: snd('L') },
    jM: { kind: 'normal', input: { btn: 'M', stance: 'air' }, clip: 'jL', ...P(6, 6, 8), holdToLand: true,
      poses: { startup: [0, 1], active: [2], recovery: [3, 4] }, ...hitM, damage: 54, guard: 'overhead', sound: snd('M') },
    jH: { kind: 'normal', input: { btn: 'H', stance: 'air' }, clip: 'jH', ...P(11, 8, 10), holdToLand: true,
      poses: { startup: [0, 1, 2], active: [3, 4], recovery: [5, 6] }, ...hitH, damage: 80, guard: 'overhead', sound: snd('H') },
    jE: { kind: 'normal', input: { btn: 'E', stance: 'air' }, clip: 'jH', ...P(13, 8, 10), holdToLand: true,
      poses: { startup: [0, 1, 2], active: [3, 4], recovery: [5, 6] }, ...hitE, damage: 88, guard: 'overhead', sound: snd('E') },

    // ── throw: grab (1), pull in, hold the foe up at the big eye (3–5, hanging from
    //    Strike_M), wind back, fling (7: damage + release), settle ──
    throw: { kind: 'throw', input: { kind: 'throw' }, clip: 'throw', ...P(3, 2, 20),
      poses: { startup: [0], active: [1], recovery: [9] }, strength: 'T',
      grab: { reach: 30, damage: 120, breakable: true, frames: 40, release: 25, poses: [2, 3, 4, 5, 6, 7, 8, 9], throwVx: 5, dread: 6, hold: 'M' },
      sound: { start: 'whiff-light', hit: 'throw' } },

    // ── specials ──
    // All-in-One (↓↘→ + Light / Medium): three orbs, fired one after another (L slow, M fast).
    '236L': { ...allInOne('L', 4, 24), label: 'All-in-One (slow orbs)' },
    '236M': { ...allInOne('M', 7, 26), label: 'All-in-One (fast orbs)' },
    // The Gate (↓↙← + Medium): a portal pair, no hitbox. Invulnerable while sunk (frames 3–5).
    '214M': { kind: 'special', input: { btn: 'M', stance: 'stand', motion: 'qcb' }, clip: 'special2', ...P(10, 12, 20), label: 'The Gate (hold back: exit in front)',
      poses: { startup: [0, 1, 2], active: [3, 4, 5], recovery: [6, 7, 8, 9] }, strength: 'S',
      invuln: [10, 21], throwInvuln: true,
      // Portal opens at t 10 (frame 3), the god moves at t 22 (between frames 5 and 6).
      teleport: { open: 10, at: 22, behind: 70, front: 260 },
      sound: { start: 'special-yogsothoth-2' } },
    // The Key (→↓↘ + Heavy): anti-air key-turn (Strike_H); on hit the foe's position rewinds 1 s.
    '623H': { kind: 'special', input: { btn: 'H', stance: 'stand', motion: 'dp' }, clip: 'special3', ...P(12, 8, 24), label: 'The Key (anti-air, rewinds the foe)',
      poses: { startup: [0, 1, 2], active: [3, 4], recovery: [5, 6, 7, 8, 9] }, strength: 'S',
      damage: 85, chip: 8, hitstun: 24, blockstun: 18, push: 20, dread: 7, guard: 'mid', knockdown: true,
      launch: { vx: 1, vy: 7 }, invulnAir: [1, 12], rewind: 60,
      sound: { start: 'special-yogsothoth-3', hit: 'hit-heavy', block: 'block' } },

    // ── Madness: Beyond the Gate (90° → 180° → 270°) ──
    madness: { kind: 'madness', input: { kind: 'madness' }, clip: 'madness', ...P(18, 6, 24),
      poses: { startup: [0, 1, 2, 3, 4], active: [5, 6], recovery: [7, 8, 9, 10, 11] }, strength: 'E',
      damage: 50, chip: 0, hitstun: 30, blockstun: 16, push: 30, dread: 0, guard: 'mid', freeze: 12, cost: 50,
      madden: true, fx: { hit: 'hueroll' }, sound: { start: 'madness-cast', hit: 'madness-hit', block: 'block' } },

    // ── Horror: "Through the Gate" ── windup 0–2 over the freeze, 3–4, then the gaze.
    horror: { kind: 'horror', input: { kind: 'horror' }, clip: 'horror', ...P(20, 20, 30),
      freezePoses: [0, 1, 2],
      poses: { startup: [3, 4], active: [5, 6, 7], recovery: [8, 9, 10, 11] }, strength: 'E',
      damage: 350, chip: 35, hitstun: 40, blockstun: 22, push: 40, dread: 0, guard: 'mid', freeze: 36, cost: 100,
      horror: true, knockdown: true, launch: { vx: 3, vy: 10 },
      // The reach-ahead gaze: from the top orb's eye (Strike_H) out ahead at head height.
      boxes: { 5: { hit: [[60, -330, 370, 270]] }, 6: { hit: [[60, -330, 370, 270]] }, 7: { hit: [[60, -330, 370, 270]] } },
      sound: { start: 'horror-freeze', hit: 'horror-hit', block: 'block' } },
  },

  // CPU roles (ai.js): The Key anti-airs, All-in-One zones, the Gate escapes / crosses up.
  ai: { aa: '623H', proj: ['236L', '236M'], teleport: '214M', plan: 'keepaway' },
};
