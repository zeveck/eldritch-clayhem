// cluster.js: shared helpers for the floating-cluster body plan (Yog-Sothoth): a hovering heap of opal spheres
// round a dark core, some with a single slit eye, ropy tendrils, beaded chains and smoke wisps below.
// Pass it the toolkit build() was given:
//   const K = cluster({ sd, op, piece, bead, onSurface });
//
// Body plan (the parts a cluster god is expected to have, so its poses can be shared):
//   body      pivot at the floor point under it (the anchor); holds the dark core sphere and the fixed spheres.
//             The game treats it as grounded: idle bobs it with a small move up and down.
//   orbitA/B  children of body, pivot at the cluster centre: rings of spheres that turn a little about y
//             (and tip about x/z) so the cluster seems to orbit.
//   head      the big eyed sphere at the top front (Head attach point).
//   wisp      a bending child of body, pivot at the cluster's bottom, hanging down to the floor: violet smoke.
//   strikers  bending parts (bones 3) on body, each with a Strike_* attach point at its tip:
//             orbL (small orb, short tendril), orbM (medium orb clump), orbH (large orb on top), chainE (beaded chain).

export const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
export const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export function cluster({ sd, op, piece, bead, onSurface }) {
  // A bag collects shapes per (colour, detail, material) and turns each group into one piece: many spheres of one
  // clay make one piece, which keeps the triangle and piece counts down.
  function bag(part) {
    const groups = new Map();
    let seed = 1;
    return {
      add(shape, colour, opts = {}) {
        const key = `${colour}|${opts.detail ?? 56}|${opts.mat ?? 'm'}`;
        if (!groups.has(key)) groups.set(key, { colour, opts, shapes: [] });
        groups.get(key).shapes.push(shape);
      },
      flush(mats, base = 0) {
        for (const g of groups.values()) {
          const { mat = 'm', detail = 56, ...rest } = g.opts;
          part.add(piece(g.shapes.length > 1 ? op.union(...g.shapes) : g.shapes[0], g.colour,
            { seed: base + seed++, detail, lumps: 0.55, dents: 0.9, material: mats[mat], ...rest }));
        }
      },
    };
  }
  // An opal sphere: a slightly squashed ball in one clay, with sheen patches of the other clays pressed on
  // (skins), so each ball shows pink, teal and gold together. Returns the base shape (to seat eyes on).
  function opal(b, c, r, colour, sheens = [], { detail, patch = 0.62, thick = 0.014, sq = 0.94 } = {}) {
    const ball = sd.ellipsoid(c[0], c[1], c[2], r, r * sq, r * (0.97 + 0.03 * Math.sin(c[0] * 40)));
    const d = detail ?? Math.min(100, Math.max(24, Math.round(2.45 / r)));
    b.add(ball, colour, { detail: d });
    for (const [dir, col, s = 1] of sheens) {
      const p = onSurface(ball, c, norm(dir), 0);
      const th = Math.max(thick, r * 0.17);
      b.add(op.skin(ball, sd.sphere(...p, r * patch * s), th), col, { detail: Math.round(Math.max(d, 0.95 / th)) });
    }
    return ball;
  }
  // A single slit eye pressed into a sphere: a gold bead half out of the surface, an eyelid rim rolled round
  // it (in the ball's clay, into the bag), and a dark vertical slit pupil on the bead.
  function eye(b, part, ball, c, dir, re, { colour = 0xefd98a, lidColour, pupil = 0x2a1426, isEye = true, sink = 0.45 } = {}) {
    const n = norm(dir);
    const p = onSurface(ball, c, n, 0);
    const e = add(p, n, -re * sink);
    part.add(bead(e, re, colour, { eye: isEye }));
    // lid rim
    const up0 = Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    const u = norm(cross(n, up0)), v = norm(cross(u, n));
    const rim = [];
    for (let i = 0; i <= 14; i++) {
      const a = i / 14 * Math.PI * 2;
      rim.push(add(add(add(e, n, re * 0.32), u, Math.cos(a) * re * 1.02), v, Math.sin(a) * re * 1.02));
    }
    if (lidColour != null) b.add(sd.coil(rim, re * 0.28), lidColour, { detail: Math.round(Math.max(60, 1.5 / (re * 0.28))) });
    // slit pupil: a coil seated on the bead's front, along its up direction
    const pts = [];
    for (let i = 0; i <= 8; i++) {
      const t = -0.62 + 1.24 * i / 8;
      pts.push(add(e, norm(add(n, v, t)), re * 1.0));
    }
    const w = re * 0.13;
    part.add(piece(op.blend(w * 0.5, sd.coil(pts.slice(0, 5), w * 0.45, w), sd.coil(pts.slice(4), w, w * 0.45)), pupil,
      { seed: 900 + Math.round(re * 1000), detail: Math.round(1.4 / w), lumps: 0, dents: 0, ao: 0.4, material: { detail: 0.3, shine: 0.9, prints: 0, wax: 0.2, tint: 0.1 } }));
    return e;
  }
  // A ropy tendril: a tapered coil along a path, with a twist groove suggested by a second thin coil wound round it.
  function rope(path, r0, r1) {
    return sd.coil(path, r0, r1);
  }
  // A curl: from `start` along `dir` for `len`, ending in a hooked curl of radius `cr` turning about `axis`.
  function curl(start, dir, len, cr, axis = [0, 0, 1], n = 10) {
    const d = norm(dir), ax = norm(axis), side = norm(cross(ax, d));
    const pts = [start];
    const mid = add(start, d, len);
    pts.push(add(start, d, len * 0.5), mid);
    const cc = add(mid, side, cr);
    for (let i = 1; i <= n; i++) {
      const a = i / n * Math.PI * 1.5;
      const rr = cr * (1 - 0.35 * i / n);
      pts.push(add(add(cc, side, -Math.cos(a) * rr), d, Math.sin(a) * rr));
    }
    return pts;
  }
  return { bag, opal, eye, rope, curl, norm, add };
}

// Shared cluster poses. Striker names can be given.
export function clusterPoses({ L = 'orbL', M = 'orbM', H = 'orbH', E = 'chainE' } = {}) {
  return {
    // Hover breath: the whole cluster drifts up and the rings turn one way, then sinks and they turn back.
    floatUp: {
      body: { move: [0, 0.028, 0] }, orbitA: { turn: [0.03, 0.14, 0.02] }, orbitB: { turn: [-0.04, -0.16, 0] },
      head: { turn: [-0.04, 0.05, 0.03] }, wisp: { bend: [0.04, 0.05, 0.09] },
      [L]: { bend: [-0.08, 0, 0.05] }, [M]: { bend: [0.06, 0, -0.06] }, [H]: { bend: [-0.05, 0, 0.04] }, [E]: { bend: [0.08, 0.05, 0] },
    },
    floatDown: {
      body: { move: [0, -0.012, 0] }, orbitA: { turn: [-0.02, -0.1, -0.02] }, orbitB: { turn: [0.03, 0.12, 0.02] },
      head: { turn: [0.04, -0.04, -0.02] }, wisp: { bend: [-0.03, -0.04, -0.08] },
      [L]: { bend: [0.08, 0, -0.04] }, [M]: { bend: [-0.05, 0, 0.05] }, [H]: { bend: [0.04, 0, -0.04] }, [E]: { bend: [-0.07, -0.04, 0] },
    },
    // Crouch: pull the spheres in low.
    huddle: {
      body: { move: [0, -0.1, 0] }, orbitA: { turn: [0.15, 0, 0] }, orbitB: { turn: [0.2, 0, 0] }, head: { turn: [0.2, 0, 0], move: [0, -0.04, 0.02] },
      wisp: { bend: [0.2, 0, 0.1] }, [H]: { turn: [0.6, 0, 0] }, [M]: { bend: [0.3, 0, 0] }, [E]: { bend: [0.2, 0, 0] },
    },
  };
}
