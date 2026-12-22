// rules/data/capsule.boxes.js: hand-written boxes for the capsule fighter,
// in the same shape tools/repack.py will generate for each god.
//
// ───────────────────────────── BOXES SCHEMA ─────────────────────────────
// export default {
//   god: '<id>',
//   heightPx: n,                      // model height in px at game size
//   frame: [x, y, w, h],              // the sprite frame rect (a clip may give its own `frame`)
//   clips: {
//     '<clip>': { frames: [            // one entry per clip frame
//       { hurt: [[x, y, w, h], …],     // hurtboxes (loops: one union box set per clip)
//         hit:  [[x, y, w, h], …],     // hitboxes (strike-pose / active frames only)
//         tip?: [x, y],                // striker tip (Strike_* attach point), for FX/debug
//         core?: [x, y] }, … ] },
//   },
//   ents: { '<entity>': [x, y, w, h] } // projectile / minion boxes (alpha box × 0.8)
// }
// All boxes are px from the feet anchor, facing right, y up negative.
// Hitboxes: a square of L 36 / M 48 / H 60 / E 72 px round the tip, extended
// 40% of the way back toward Core. Active frames add a 0.6× hurtbox on the limb.
// ─────────────────────────────────────────────────────────────────────────

const SIZE = { L: 36, M: 48, H: 60, E: 72 };
const CORE = { stand: [0, -150], crouch: [0, -100], air: [0, -150], lie: [0, -25] };
const BODY = {
  stand: [[-26, -300, 52, 64], [-44, -240, 88, 130], [-38, -112, 76, 112]],
  crouch: [[-28, -196, 56, 56], [-48, -148, 96, 88], [-44, -62, 88, 62]],
  air: [[-26, -284, 52, 60], [-42, -226, 84, 120], [-36, -108, 72, 72]],
  lie: [[-130, -52, 260, 52]],
};
const r = Math.round;

// A frame with no strike.
const plain = (body, tip) => ({ hurt: BODY[body].map((b) => b.slice()), hit: [], tip: tip || null, core: CORE[body].slice() });

// A strike clip: n frames; `active` = clip frames showing the strike pose;
// the tip travels from `rest` to `reach` through startup and back after.
function strike(body, n, active, reach, rest, str) {
  const s = SIZE[str];
  const first = active[0], last = active[active.length - 1];
  const frames = [];
  for (let i = 0; i < n; i++) {
    const k = i < first ? (i + 1) / (first + 1) : i > last ? 1 - (i - last) / (n - last) : 1;
    const tip = [r(rest[0] + (reach[0] - rest[0]) * k), r(rest[1] + (reach[1] - rest[1]) * k)];
    const f = plain(body, tip);
    if (active.includes(i)) {
      const core = CORE[body];
      const bx = r((core[0] - tip[0]) * 0.4), by = r((core[1] - tip[1]) * 0.4);
      const x0 = Math.min(tip[0] - s / 2, tip[0] - s / 2 + bx), x1 = Math.max(tip[0] + s / 2, tip[0] + s / 2 + bx);
      const y0 = Math.min(tip[1] - s / 2, tip[1] - s / 2 + by), y1 = Math.min(0, Math.max(tip[1] + s / 2, tip[1] + s / 2 + by));
      f.hit.push([x0, y0, x1 - x0, y1 - y0]);
      const h = r(s * 0.6);
      f.hurt.push([tip[0] - h, tip[1] - r(h / 2), h, h]);
    }
    frames.push(f);
  }
  return { frames };
}

const loop = (body, n) => ({ frames: Array.from({ length: n }, () => plain(body)) });
const seq = (bodies) => ({ frames: bodies.map((b) => plain(b)) });

export default {
  god: 'capsule',
  heightPx: 300,
  frame: [-200, -400, 400, 400],
  clips: {
    idle: loop('stand', 20),
    walk: loop('stand', 8),
    crouch: seq(['stand', 'crouch', 'crouch', 'crouch']),
    jump: seq(['crouch', 'air', 'air', 'air', 'air', 'air', 'crouch', 'stand']),
    dash: loop('stand', 6),
    block: loop('stand', 3),
    hit: loop('stand', 4),
    victory: loop('stand', 20),
    intro: loop('stand', 22),
    knockdown: seq(['air', 'air', 'air', 'air', 'air', 'air', 'lie', 'lie', 'lie', 'lie']),
    '5L': strike('stand', 5, [2], [98, -212], [30, -170], 'L'),
    '5M': strike('stand', 7, [3], [128, -190], [30, -160], 'M'),
    '5H': strike('stand', 9, [4], [132, -150], [10, -300], 'H'),
    '5E': strike('stand', 10, [5], [158, -196], [30, -150], 'E'),
    '2L': strike('crouch', 5, [2], [104, -50], [30, -80], 'L'),
    '2H': strike('crouch', 9, [4], [158, -28], [20, -60], 'H'),
    jL: strike('air', 5, [2], [86, -130], [30, -170], 'L'),
    jH: strike('air', 7, [3], [92, -70], [30, -160], 'H'),
    throw: strike('stand', 10, [], [70, -180], [30, -160], 'M'),
    special1: strike('stand', 10, [], [90, -170], [20, -150], 'M'),
    special2: strike('stand', 10, [], [80, -160], [20, -150], 'H'),
    special3: strike('stand', 10, [2, 3, 4], [64, -330], [30, -120], 'H'),
    madness: strike('stand', 12, [6], [126, -200], [0, -220], 'E'),
    horror: strike('stand', 12, [], [160, -220], [20, -200], 'E'),
  },
  ents: {
    orb: [-26, -26, 52, 52],
  },
};
