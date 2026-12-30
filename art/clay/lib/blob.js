// blob.js: shared helpers for blob-bodied gods (Shoggoth): a legless mass of protoplasm with socketed bead
// eyes, coiled ooze, and pseudopods that bend. Pass it the toolkit build() was given:
//   const B = blob({ sd, op, piece, bead, onSurface });
//
// Body plan (the parts a blob god is expected to have, so its poses can be shared):
//   body      pivot at the floor; the puddle skirt; squashes (crouch = flatten, slam = squash).
//   dome      a bending child of body (bones 3), pivot BELOW the floor so its bones run up the mass:
//             bend bones 1 and 2 to lean / slam the upper body; leave bone 0 still.
//   head      a face lobe on the dome (mouths, the biggest eyes).
//   strikers  bending parts on the dome, each with a Strike_* attach point at its tip.

const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];

export function blob({ sd, op, piece, bead, onSurface }) {
  // A socketed eye on a surface: a raised lid lump (blend it into the base), a socket to carve, and the bead.
  // dir is the way the eye looks, from `centre` (a point inside `shape`).
  // clay: true gives a clay eyeball shape (ball) instead of a bead, to merge many small eyes into one piece.
  function eye(shape, centre, dir, r, { lid = 1.7, colour = 0xd2ea8c, isEye = false, clay = false } = {}) {
    const n = norm(dir), p = onSurface(shape, centre, n, 0);
    const lump = sd.sphere(...add(p, n, -r * 0.4), r * lid);
    const socket = sd.sphere(...add(p, n, r * 1.25), r * 1.02);
    const ballAt = add(p, n, r * 0.45);
    const b = clay ? null : bead(ballAt, r, colour, { eye: isEye });
    return { lump, socket, bead: b, ball: sd.sphere(...ballAt, r), at: p, clay };
  }
  // Many eyes on one base shape: returns { shape (lumps blended, sockets carved), beads }.
  // specs: [dir, r, clay?]; beads for the big ones, `balls` (one union shape) for the clay ones.
  function eyed(base, centre, specs, { k = 0.012, carveK = 0.006, colour, isEye = false } = {}) {
    const eyes = specs.map(([dir, r, clay]) => eye(base, centre, dir, r, { colour, isEye, clay: !!clay }));
    let shape = op.blend(k, base, ...eyes.map((e) => e.lump));
    shape = op.carve(carveK, shape, op.union(...eyes.map((e) => e.socket)));
    const balls = eyes.filter((e) => e.clay).map((e) => e.ball);
    return { shape, beads: eyes.filter((e) => e.bead).map((e) => e.bead), balls: balls.length ? op.union(...balls) : null, eyes };
  }
  // A pseudopod: a tapering coil along `path` (from its root out), with a knobbly fist of blobs at the tip.
  function pseudopod(path, r0, r1, { knob = 1.6, k = 0.02 } = {}) {
    const tip = path[path.length - 1], prev = path[path.length - 2];
    const d = norm([tip[0] - prev[0], tip[1] - prev[1], tip[2] - prev[2]]);
    const R = r1 * knob;
    const fist = [
      sd.sphere(...add(tip, d, R * 0.2), R),
      sd.sphere(...add(add(tip, d, -R * 0.3), [0.7, 0.3, 0.4], R * 0.75), R * 0.6),
      sd.sphere(...add(add(tip, d, -R * 0.1), [-0.6, -0.2, 0.6], R * 0.75), R * 0.55),
      sd.sphere(...add(add(tip, d, R * 0.5), [0.1, 0.8, -0.4], R * 0.6), R * 0.5),
    ];
    return op.blend(k, sd.coil(path, r0, r1), ...fist);
  }
  // A coil of ooze laid on a surface: points given as directions from `centre`, seated with onSurface.
  function fold(shape, centre, dirs, r0, r1 = r0, sink = 0.01) {
    return sd.coil(dirs.map((d) => onSurface(shape, centre, norm(d), sink)), r0, r1);
  }
  // Directions round a ring at height dy (relative), from yaw a0 to a1 (radians, 0 = +Z, +pi/2 = +X).
  function ring(a0, a1, n, dy) {
    return Array.from({ length: n }, (_, i) => { const a = a0 + (a1 - a0) * i / (n - 1); return [Math.sin(a), dy, Math.cos(a)]; });
  }
  return { eye, eyed, pseudopod, fold, ring, norm, add };
}

// Shared blob poses. Strikers are named by the caller: { small, big, spike } part names.
// dome bends use per-bone lists so bone 0 (below the floor) stays still.
export function blobPoses({ small = 'podSmall', big = 'podBig', spike = 'spike' } = {}) {
  return {
    // Breath: the mass sags wide, then swells tall; the raised pseudopod sways.
    sag: { body: { squash: 0.93 }, dome: { bend: [[0, 0, 0], [0.03, 0, 0.02], [0.03, 0, 0.02]] }, [big]: { bend: [0.06, 0, 0.05] }, [small]: { bend: [0.05, 0, 0] }, head: { turn: [0.05, 0, 0] } },
    swell: { body: { squash: 1.06 }, dome: { bend: [[0, 0, 0], [-0.02, 0, -0.02], [-0.03, 0, -0.01]] }, [big]: { bend: [-0.07, 0, -0.04] }, [small]: { bend: [-0.04, 0, 0] }, [spike]: { bend: [-0.03, 0, 0] }, head: { turn: [-0.04, 0, 0] } },
    // Crouch: flatten. Body squash only stretches the skirt (children are never stretched) and, with the dome's
    // pivot below the floor, a squash of 0.7 would LIFT the dome by 0.06: so the dome is moved down to cancel it, its
    // top folded forward (along the screen, given body's staging turn of -0.6 about y), the big pseudopod laid
    // down over its near side (toward the camera), and the small one lifted clear of the floor.
    flatten: { body: { squash: 0.7 }, dome: { move: [0, -0.06, 0], bend: [[0, 0, 0], [0.1, 0, -0.07], [0.35, 0, -0.24]] }, [big]: { turn: [-0.3, 0, 1.3], bend: [0.25, 0, 0] }, [small]: { turn: [-0.3, 0.15, 0] }, head: { turn: [0.1, 0, 0] } },
  };
}
