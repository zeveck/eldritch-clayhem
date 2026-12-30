// radial.js: shared helpers for radially built gods (the Elder Thing): a ridged barrel on a five-armed starfish
// base, a starfish head on a neck bulb, branching tendril arms and fan wings round the barrel.
// Pass it the toolkit build() was given:
//   const R = radial({ sd, op, piece, bead, onSurface });
//
// Body plan (the parts a radial god is expected to have, so poses can be shared):
//   body      pivot at the floor; the base hub. Never squash it in a pose that keeps the feet planted
//             (the base arms are bending children and can't squash with it); squash `torso` instead.
//   legXX     five bending base arms (bones 3) on the body, pivot at the hub; one is the stomp striker.
//   torso     the barrel, pivot at its bottom on the hub; squashes (breath), leans.
//   head      a bending part (bones 3) on the torso: the neck bulb and the star-head (headbutt striker).
//   armXX     five bending tendril arms on the torso, pivot at the shoulder.
//   wingR/L   bending fan wings on the torso's sides, pivot at the wing root.
//
// Local frames: an arm, leg or wing is built along +Z ("out"), Y up, then placed with a yaw (0 = +Z, the
// front; -pi/2 = -X, the model's own right, the near side in the game's sprites) at a root point.

const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
// Same turns as op.rotateX / op.rotateY.
const rotX = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [p[0], c * p[1] - s * p[2], s * p[1] + c * p[2]]; };
const rotY = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [c * p[0] + s * p[2], p[1], -s * p[0] + c * p[2]]; };
const rotZ = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [c * p[0] - s * p[1], s * p[0] + c * p[1], p[2]]; };

export function radial({ sd, op, onSurface }) {
  // Place a local-frame point / shape: roll about Z, tilt about X (+ tips "out" down), then yaw, then move to `at`.
  const pt = (p, yaw, at, tilt = 0, roll = 0) => add(rotY(rotX(rotZ(p, roll), tilt), yaw), at);
  const place = (f, yaw, at, tilt = 0, roll = 0) => op.move(op.rotateY(op.rotateX(op.rotateZ(f, roll), tilt), yaw), ...at);
  const dirOf = (yaw, up = 0) => norm([Math.sin(yaw), up, Math.cos(yaw)]);

  // The barrel: a fat cylinder melted into an ellipsoid, five vertical ridges (yaws), shallow ring wrinkles.
  function barrel({ y0 = 0.14, y1 = 0.74, r = 0.2, bulge = 0.03, yaws, ridgeR = 0.028, wrinkles = [] }) {
    const cy = (y0 + y1) / 2, hh = (y1 - y0) / 2;
    const core = op.blend(0.06, sd.cylinder(0, cy, 0, r, hh, 0.07), sd.ellipsoid(0, cy, 0, r + bulge, hh * 0.92, r + bulge));
    const C = [0, cy, 0];
    const ridges = yaws.map((a) => {
      const pts = [];
      for (let i = 0; i <= 8; i++) { const t = i / 8, y = y0 + 0.05 + (y1 - y0 - 0.1) * t; pts.push(onSurface(core, [0, y, 0], [Math.sin(a), 0, Math.cos(a)], ridgeR * 0.6)); }
      return sd.coil(pts, ridgeR, ridgeR * 0.9);
    });
    let shape = op.blend(0.03, core, ...ridges);
    // wrinkles: rings laid just outside the barrel's surface at height y (never inside it: a ring under the
    // surface hollows a thin skin that tears)
    for (const w of wrinkles) {
      const y = Array.isArray(w) ? w[0] : w, sp = onSurface(core, [0, y, 0], [1, 0, 0], 0);
      shape = op.carve(0.008, shape, sd.torus(0, y, 0, Math.hypot(sp[0], sp[2]) + 0.004, 0.009));
    }
    return { shape, core, centre: C };
  }

  // A tendril arm along local +Z: a tapering coil along `path`, and at its end `n` branching fingers that curl.
  // Returns { arm, fingers, tip } in local space (tip = the far point, for Strike_*).
  function tendril(path, r0, r1, { n = 4, len = 0.09, fr0 = 0.017, fr1 = 0.011, curl = 1, spread = 0.9 } = {}) {
    const arm = sd.coil(path, r0, r1);
    const end = path[path.length - 1], prev = path[path.length - 2];
    const d = norm([end[0] - prev[0], end[1] - prev[1], end[2] - prev[2]]);
    const side = norm([d[2], 0, -d[0]]), up = norm([-(side[1] * d[2] - side[2] * d[1]), -(side[2] * d[0] - side[0] * d[2]), -(side[0] * d[1] - side[1] * d[0])]);
    const fingers = [];
    let tip = end, best = -1;
    for (let i = 0; i < n; i++) {
      const a = (i / (n - 1) - 0.5) * 2 * spread;       // fan across
      const fd = norm(add(add(d, side, Math.sin(a) * 0.9), up, Math.cos(a * 1.7) * 0.25));
      const base = add(end, d, -r1 * 0.6);
      const p1 = add(base, fd, len * 0.45);
      const p2 = add(add(p1, fd, len * 0.35), up, -len * 0.25 * curl);
      const p3 = add(add(p2, fd, len * 0.12), up, -len * 0.4 * curl);
      const p4 = add(add(p3, fd, -len * 0.12), up, -len * 0.22 * curl);
      fingers.push(sd.coil([base, p1, p2, p3, p4], fr0, fr1));
      const reach = p2[0] * d[0] + p2[1] * d[1] + p2[2] * d[2];
      if (reach > best) { best = reach; tip = p2; }
    }
    return { arm, fingers: op.union(...fingers), tip: add(end, d, len * 0.6) };
  }

  // A starfish arm along local +Z lying on the floor (y down to 0), arched; an ochre pointed toe at the tip.
  function baseArm({ len = 0.42, r0 = 0.08, r1 = 0.04, arch = 0.05, hub = 0.06 } = {}) {
    const pts = [[0, r0 * 1.1, hub], [0, r0 + arch * 0.8, hub + len * 0.3], [0, r1 + arch * 0.9, hub + len * 0.58], [0, r1 * 0.9, hub + len * 0.86]];
    const arm = op.blend(0.03, sd.coil(pts, r0, r1), sd.ellipsoid(0, r0 * 0.7, hub + len * 0.25, r0 * 1.25, r0 * 0.75, len * 0.3));
    const toeAt = [0, r1 * 0.75, hub + len * 0.93];
    const toe = op.blend(0.012, sd.ellipsoid(...toeAt, r1 * 1.05, r1 * 0.8, r1 * 1.2), sd.capsule(toeAt, [0, r1 * 0.35, hub + len * 1.05], r1 * 0.7, r1 * 0.2));
    return { arm, toe, tip: [0, r1 * 0.4, hub + len * 1.05] };
  }

  // A fan wing in the local YZ plane, hinged at the origin, ribs from angle a0 to a1 (0 = +Z out, +pi/2 = up),
  // `len` long, half-thickness `th`: one broad pleated membrane (a thin disc cut to a wedge), raised ribs and
  // shallow pleat grooves pressed into both faces (never through), and a scalloped edge.
  function fanWing({ len = 0.32, a0 = -1.2, a1 = 0.35, ribs = 6, th = 0.026, scallop = 0.04 } = {}) {
    const R = (a, l) => [0, Math.sin(a) * l, Math.cos(a) * l];
    const half = sd.box(0, 1, 0, 2, 1, 2, 0.001);                       // y > 0
    let mem = sd.ellipsoid(0, 0, 0, th, len, len);
    mem = op.carve(0.012, mem, op.rotateX(half, -a1));                  // above the top rib
    mem = op.carve(0.012, mem, op.rotateX(half, Math.PI - a0));         // below the bottom rib
    const ribShapes = [], grooves = [], bites = [];
    for (let i = 0; i < ribs; i++) {
      const a = a0 + (a1 - a0) * i / (ribs - 1);
      for (const s of [-1, 1]) ribShapes.push(sd.capsule([s * th * 0.5, ...R(a, 0.03).slice(1)], [s * th * 0.45, ...R(a, len * 0.97).slice(1)], th * 0.75, th * 0.5));
      if (i < ribs - 1) {
        const m = a0 + (a1 - a0) * (i + 0.5) / (ribs - 1);
        for (const s of [-1, 1]) grooves.push(sd.capsule([s * (th + 0.006), ...R(m, 0.06).slice(1)], [s * (th + 0.004), ...R(m, len * 0.9).slice(1)], 0.012));
        bites.push(sd.sphere(...R(m, len * 1.0), scallop));
      }
    }
    mem = op.carve(0.004, mem, op.union(...grooves));
    mem = op.blend(0.01, mem, ...ribShapes, sd.ellipsoid(0, 0, 0.01, th * 1.5, 0.05, 0.05));
    mem = op.carve(0.01, mem, op.union(...bites));
    return { membrane: mem, tip: R((a0 + a1) / 2, len) };
  }

  // A five-pointed star (local: lying in the XZ plane at the origin, one point toward +Z), with a ridge on each
  // point's top; returns the shape and the tip points (for eye stalks).
  function star({ R = 0.18, r0 = 0.065, r1 = 0.025, thick = 0.6, k = 0.04 } = {}) {
    const pts = [], arms = [], ridges = [];
    for (let i = 0; i < 5; i++) {
      const a = i * 2 * Math.PI / 5, d = [Math.sin(a), 0, Math.cos(a)];
      const tip = add([0, 0, 0], d, R);
      pts.push({ tip, dir: d, yaw: a });
      arms.push(op.scale(sd.capsule([d[0] * 0.03, 0, d[2] * 0.03], tip, r0, r1), 1, thick, 1));
      ridges.push(sd.capsule([d[0] * 0.04, r0 * thick * 0.75, d[2] * 0.04], [d[0] * R * 0.85, r1 * thick * 0.7, d[2] * R * 0.85], 0.014, 0.008));
    }
    const disc = sd.ellipsoid(0, 0, 0, r0 * 1.25, r0 * thick * 1.1, r0 * 1.25);
    return { shape: op.blend(k, disc, ...arms), ridges: op.union(...ridges), tips: pts };
  }

  return { pt, place, dirOf, barrel, tendril, baseArm, fanWing, star, norm, add, rotX, rotY, rotZ };
}

// Shared radial poses. Parts are named by the caller; wings are [name, sign] (sign +1 opens it with +y bend).
export function radialPoses({ arms = [], wings = [], head = 'head' } = {}) {
  const each = (names, v) => Object.fromEntries(names.map((n) => [n, v]));
  return {
    // Breath: the barrel swells tall, arms lift a touch, wings open; then it settles low.
    inhale: { torso: { squash: 1.035, turn: [-0.02, 0, 0] }, [head]: { bend: [-0.04, 0.03, 0] }, ...each(arms, { bend: [-0.06, 0, 0] }), ...Object.fromEntries(wings.map(([n, s]) => [n, { bend: [0, s * 0.08, 0] }])) },
    exhale: { torso: { squash: 0.97, turn: [0.025, 0, 0] }, [head]: { bend: [0.04, -0.02, 0] }, ...each(arms, { bend: [0.06, 0, 0] }), ...Object.fromEntries(wings.map(([n, s]) => [n, { bend: [0, -s * 0.05, 0] }])) },
  };
}
