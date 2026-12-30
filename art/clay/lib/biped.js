// biped.js: shared helpers for the biped body plan (Cthulhu, Dagon, Nyarlathotep, King in Yellow).
// Pass the toolkit build() was given ({ sd, op, piece, onSurface, ... }) as the first argument.
//
// Conventions (claygen): puppet units (~1 tall), standing on y = 0, facing +Z; the model's own right is
// -X (the near side in a right-facing sprite). Side s = -1 is right (R), s = +1 is left (L).
//
// The rig every biped here uses, so fighting clips can be shared and copied between gods:
//   body   pivot at the feet (0,0,0): the pelvis. Moves the whole fighter (crouch, jump, knockdown).
//   chest  child of body, pivot at the waist: hunch / lean / twist, and squash for breathing.
//   head   child of chest, pivot at the neck.
//   armR / armL   children of chest, pivots at the shoulders, bending (3 bones: shoulder, elbow, wrist).
//   legR / legL   children of body, pivots at the hips, bending (2 bones: hip, knee).
//   footR / footL children of the legs, pivots at the ankles (turn them back against a leg's swing).
// Attach points: Head (top centre of the head), Core (centre of mass), Strike_L/M/H/E (striker tips).

const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
const lerp3 = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);

// A small seeded random (mulberry32), so scattered details are the same on every make.
export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A curling path (tentacle, tail tip, claw): starts at `base` heading along `dir`, curling toward `curlDir`,
// tighter toward the tip. len = arc length, k0 = start curvature, k1 = added by the tip, n = points.
export function curlPath(base, dir, curlDir, { len = 0.3, k0 = 1, k1 = 12, n = 14 } = {}) {
  const u = norm(dir);
  const d = curlDir[0] * u[0] + curlDir[1] * u[1] + curlDir[2] * u[2];
  const v = norm(curlDir.map((x, i) => x - d * u[i]));
  const pts = [base.slice()];
  let p = base.slice(), phi = 0;
  const ds = len / (n - 1);
  for (let i = 1; i < n; i++) {
    const s = i / (n - 1);
    phi += (k0 + k1 * s * s * s) * ds;
    const h = norm([0, 1, 2].map((j) => Math.cos(phi) * u[j] + Math.sin(phi) * v[j]));
    p = p.map((x, j) => x + h[j] * ds);
    pts.push(p.slice());
  }
  return pts;
}

// A limb as a chain of tapered capsules through `pts` with radii `r` (one per point), melted at the joints.
export function limb({ sd, op }, pts, r, k = 0.02) {
  const segs = [];
  for (let i = 0; i < pts.length - 1; i++) segs.push(sd.capsule(pts[i], pts[i + 1], r[i], r[i + 1]));
  return segs.length === 1 ? segs[0] : op.blend(k, ...segs);
}

// Scale bumps scattered over a shape: `n` flattened lumps seated on its surface with onSurface, melted in.
// centres: inner points to shoot rays from (one is picked per bump); keep(dir) filters directions.
export function scales({ sd, op, onSurface }, base, centres, { n = 20, r = 0.03, flat = 0.45, k = 0.012, seed = 7, keep = () => true } = {}) {
  const rand = rng(seed), bumps = [];
  let tries = 0;
  while (bumps.length < n && tries++ < n * 20) {
    const dir = norm([rand() * 2 - 1, rand() * 2 - 1, rand() * 2 - 1]);
    if (!keep(dir)) continue;
    const c = centres[Math.floor(rand() * centres.length)];
    const p = onSurface(base, c, dir, r * flat * 0.6);
    const rr = r * (0.7 + rand() * 0.6);
    bumps.push(sd.sphere(p[0], p[1], p[2], rr * flat + 0.004));
  }
  return bumps.length ? op.blend(k, base, ...bumps) : base;
}

// Flat-bottom a shape at the floor (y = 0).
export const floorCut = ({ sd, op }, f) => op.intersect(f, sd.box(0, 0.6, 0, 2, 0.6, 2, 0.001));

// A clawed leg: thigh and shin as one bending part (pivot at the hip, 2 bones) and a foot as its child
// (pivot at the ankle) with `toes` toes and bone-coloured claws, cut flat on the floor.
// opts: side (-1 right / +1 left), hip, knee, ankle ([x,y,z]); thigh/knee/shin radii; skin, claw colours;
// toes (3), toeLen, footR ([rx,ry,rz]); mat; seed; detail; scaleBumps (n); heelClaw.
export function clawLeg(kit, parent, o) {
  const { sd, op, piece } = kit;
  const s = o.side, tag = s < 0 ? 'R' : 'L';
  const leg = parent.part(`leg${tag}`, { at: o.hip }).bend({ bones: 2 });
  let legShape = op.blend(0.03,
    sd.capsule(o.hip, o.knee, o.rThigh ?? 0.085, o.rKnee ?? 0.065),
    sd.capsule(o.knee, o.ankle, o.rKnee ?? 0.065, o.rAnkle ?? 0.045));
  // a thick haunch where the thigh meets the hip
  legShape = op.blend(0.04, legShape, sd.ellipsoid(...lerp3(o.hip, o.knee, 0.35), (o.rThigh ?? 0.085) * 1.15, (o.rThigh ?? 0.085) * 1.25, (o.rThigh ?? 0.085) * 1.1));
  if (o.scaleBumps) legShape = scales(kit, legShape, [lerp3(o.hip, o.knee, 0.4), o.knee, lerp3(o.knee, o.ankle, 0.5)], { n: o.scaleBumps, r: 0.032, seed: (o.seed ?? 1) * 13 + 3 });
  leg.add(piece(legShape, o.skin, { seed: o.seed ?? 1, detail: o.detail ?? 60, lumps: 0.9, material: o.mat }));

  const foot = leg.part(`foot${tag}`, { at: o.ankle });
  const [ax, , az] = o.ankle;
  const fr = o.footR ?? [0.065, 0.045, 0.085];
  const fc = [ax + s * 0.01, fr[1] * 0.75, az + fr[2] * 0.45];
  let footShape = op.blend(0.03,
    sd.ellipsoid(fc[0], fc[1], fc[2], fr[0], fr[1], fr[2]),
    sd.capsule(o.ankle, [fc[0], fc[1] + 0.01, fc[2] - 0.02], o.rAnkle ?? 0.045, fr[0] * 0.8));
  const nToes = o.toes ?? 3, toeLen = o.toeLen ?? 0.07, claws = [];
  for (let i = 0; i < nToes; i++) {
    const a = (i - (nToes - 1) / 2) * 0.5;                       // fan the toes
    const dir = [Math.sin(a) * 0.9, 0, Math.cos(a)];
    const base = [fc[0] + dir[0] * fr[2] * 0.5, 0.032, fc[2] + dir[2] * fr[2] * 0.55];
    const tip = [base[0] + dir[0] * toeLen, 0.026, base[2] + dir[2] * toeLen];
    footShape = op.blend(0.015, footShape, sd.capsule(base, tip, 0.03, 0.024));
    // a hooked claw from the toe's end, curling down to the floor
    const cb = [tip[0] + dir[0] * 0.012, 0.03, tip[2] + dir[2] * 0.012];
    claws.push(sd.coil([cb, [cb[0] + dir[0] * 0.03, 0.026, cb[2] + dir[2] * 0.03], [cb[0] + dir[0] * 0.052, 0.008, cb[2] + dir[2] * 0.052]], 0.019, 0.005));
  }
  if (o.heelClaw !== false) {
    const hb = [fc[0], 0.03, fc[2] - fr[2] * 0.85];
    claws.push(sd.coil([hb, [hb[0], 0.022, hb[2] - 0.03], [hb[0], 0.006, hb[2] - 0.045]], 0.017, 0.005));
  }
  foot.add(piece(floorCut(kit, footShape), o.skin, { seed: (o.seed ?? 1) + 50, detail: o.footDetail ?? 90, floor: 0, lumps: 0.8, material: o.mat }));
  foot.add(piece(floorCut(kit, op.union(...claws)), o.claw, { seed: (o.seed ?? 1) + 60, detail: o.clawDetail ?? 260, floor: 0, lumps: 0.3, dents: 0.5, material: o.clawMat ?? o.mat }));
  return { leg, foot };
}

// Pose helpers -------------------------------------------------------------------------------------

// Bend a 2-bone leg so its knee folds by `k` radians (thigh forward, shin back), turning the foot back flat.
// Returns pose entries for one leg; drop the body by about drop(k) to keep the feet on the floor.
export function kneeBend(tag, k, footTurn = null) {
  return {
    [`leg${tag}`]: { bend: [[-k, 0, 0], [k * 2, 0, 0]] },
    [`foot${tag}`]: { turn: [footTurn ?? -k, 0, 0] },
  };
}

// Merge pose objects part by part (later ones win per key).
export function mergePose(...ps) {
  const out = {};
  for (const p of ps) for (const [part, v] of Object.entries(p || {})) out[part] = { ...(out[part] || {}), ...v };
  return out;
}

// A breathing idle that closes: rest -> breathe (held a beat) -> rest, over `frames` at 12 fps.
export function idleClip(frames = 20, pose = 'breathe') {
  const top = Math.round(frames * 0.45), hold = Math.round(frames * 0.6);
  return { loop: true, keys: [[0, 'rest'], [top, pose], [hold, pose], [frames, 'rest']] };
}

// A flat slab of clay in the XY plane (z = 0) with the outline `poly` ([[x, y], ...], either winding),
// half-thickness t and rounded edges r: wing membranes, fins, cloth. Turn and move it into place.
export function slab(poly, t = 0.014, r = 0.006) {
  const n = poly.length;
  const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]);
  const f = (x, y, z) => {
    let d = Infinity, sgn = 1;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const [ax, ay] = poly[i], [bx, by] = poly[j];
      const ex = bx - ax, ey = by - ay, wx = x - ax, wy = y - ay;
      const h = Math.max(0, Math.min(1, (wx * ex + wy * ey) / (ex * ex + ey * ey || 1)));
      d = Math.min(d, Math.hypot(wx - ex * h, wy - ey * h));
      const c1 = y >= ay, c2 = y < by, c3 = ex * wy > ey * wx;
      if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) sgn = -sgn;
    }
    const d2 = sgn * d + r, dz = Math.abs(z) - t + r;
    return Math.hypot(Math.max(d2, 0), Math.max(dz, 0)) + Math.min(Math.max(d2, dz), 0) - r;
  };
  f.box = [Math.min(...xs) - r, Math.min(...ys) - r, -t - r, Math.max(...xs) + r, Math.max(...ys) + r, t + r];
  return f;
}

// A bare, bony leg (robed gods: King in Yellow; anyone without claws): thigh and shin as one bending part
// (pivot at the hip, 2 bones, named leg<R|L>) and a long bare foot as its child (pivot at the ankle, foot<R|L>)
// with knobbly toes, cut flat on the floor. Same rig as clawLeg, so kneeBend and shared clips work.
// opts: side, hip, knee, ankle; rThigh, rKnee, rAnkle; skin; mat; seed; detail; footDetail;
// footDir ([x, z], the way the toes point, default straight ahead), footLen (0.11), toes (4).
// Returns { leg, foot, toe } (toe: the tip of the middle toe, for a Strike_* attach point).
export function bareLeg(kit, parent, o) {
  const { sd, op, piece } = kit;
  const s = o.side, tag = s < 0 ? 'R' : 'L';
  const leg = parent.part(`leg${tag}`, { at: o.hip }).bend({ bones: 2 });
  const rT = o.rThigh ?? 0.05, rK = o.rKnee ?? 0.035, rA = o.rAnkle ?? 0.026;
  let legShape = op.blend(0.02, sd.capsule(o.hip, o.knee, rT, rK), sd.capsule(o.knee, o.ankle, rK, rA),
    sd.sphere(...o.knee, rK * 1.18));                                     // a knobbly knee
  leg.add(piece(legShape, o.skin, { seed: o.seed ?? 1, detail: o.detail ?? 70, lumps: 0.7, material: o.mat }));

  const foot = leg.part(`foot${tag}`, { at: o.ankle });
  const fd = o.footDir ?? [0, 1], d = norm([fd[0], 0, fd[1]]);
  const L = o.footLen ?? 0.11, [ax, , az] = o.ankle;
  const heel = [ax - d[0] * 0.02, 0.022, az - d[2] * 0.02];
  const ball = [ax + d[0] * L * 0.7, 0.02, az + d[2] * L * 0.7];
  let footShape = op.blend(0.02,
    sd.capsule(o.ankle, heel, rA, 0.024), sd.capsule(heel, ball, 0.026, 0.03),
    sd.ellipsoid(...lerp3(heel, ball, 0.5), 0.036, 0.026, 0.036));
  const nT = o.toes ?? 4, px = [-d[2], 0, d[0]];                          // across the foot
  let toe = ball;
  for (let i = 0; i < nT; i++) {
    const a = (i - (nT - 1) / 2) / Math.max(1, nT - 1);                 // -0.5 .. 0.5
    const b = [ball[0] + px[0] * a * 0.05, 0.018, ball[2] + px[2] * a * 0.05];
    const len = L * (0.42 - Math.abs(a) * 0.25);
    const t = [b[0] + (d[0] + px[0] * a * 0.4) * len, 0.013, b[2] + (d[2] + px[2] * a * 0.4) * len];
    footShape = op.blend(0.008, footShape, sd.capsule(b, t, 0.014, 0.011));
    if (Math.abs(a) < 0.2 || (nT === 1)) toe = t;
  }
  foot.add(piece(floorCut(kit, footShape), o.skin, { seed: (o.seed ?? 1) + 50, detail: o.footDetail ?? 120, floor: 0, lumps: 0.6, material: o.mat }));
  return { leg, foot, toe };
}

// A cloth ribbon (sash, tatter, mantle, sleeve lash): a coil along `pts` with radii r0 -> r1, pressed flat
// across `flatAxis` ('x' default: its broad face looks along X, at a side camera) to `flat` of its width.
// Built at the origin and moved, so the flattening is about the ribbon itself.
export function ribbon({ sd, op }, pts, r0, r1, { flat = 0.35, flatAxis = 'x' } = {}) {
  const c = pts.reduce((a, p) => a.map((x, i) => x + p[i] / pts.length), [0, 0, 0]);
  const local = pts.map((p) => p.map((x, i) => x - c[i]));
  const sc = flatAxis === 'x' ? [flat, 1, 1] : flatAxis === 'y' ? [1, flat, 1] : [1, 1, flat];
  return op.move(op.scale(sd.coil(local, r0, r1), ...sc), ...c);
}

// Feet planting ------------------------------------------------------------------------------------
// claygen builds a bending part's bones on a straight line from its pivot toward its farthest clay, split evenly;
// for a 2-bone leg the "knee" joint is halfway down the hip -> ankle-bottom line. These helpers redo that forward
// kinematics so a pose can move the body to keep the feet on the floor (crouches, lunges, landings).

const eul = ([x, y, z]) => {                         // three.js XYZ order: R = Rx * Ry * Rz
  const [cx, sx, cy, sy, cz, sz] = [Math.cos(x), Math.sin(x), Math.cos(y), Math.sin(y), Math.cos(z), Math.sin(z)];
  return [
    [cy * cz, -cy * sz, sy],
    [cx * sz + sx * sy * cz, cx * cz - sx * sy * sz, -sx * cy],
    [sx * sz - cx * sy * cz, sx * cz + cx * sy * sz, cx * cy],
  ];
};
const mv = (m, v) => m.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]);
const add3 = (a, b) => a.map((x, i) => x + b[i]);
const sub3 = (a, b) => a.map((x, i) => x - b[i]);

// Leg geometry for ankleOffset/plantBody: { hip, ankle, rAnkle } per side, as given to clawLeg / bareLeg; add
// `bones: 3` for a leg made with bend({ bones: 3 }) (Nyarlathotep): its joints sit at 1/3 and 2/3 of the line.
// ankleOffset(geo, legPose) -> how far the ankle moves (in the body's frame) for a leg pose entry
// ({ turn, bend } as in a pose: bend either form, 2 bones by default).
export function ankleOffset(g, me = {}) {
  const N = g.bones ?? 2;
  const A = sub3(g.ankle, g.hip), L = Math.hypot(...A), dir = A.map((v) => v / L);
  const far = L + (g.rAnkle ?? 0.045);
  const J = Array.from({ length: N }, (_, i) => dir.map((v) => (v * far * i) / N));   // J[0] = the hip
  const b = me.bend || [0, 0, 0], per = Array.isArray(b[0]) ? b : Array.from({ length: N }, () => b.map((v) => v / N));
  let v = sub3(A, J[N - 1]);
  for (let i = N - 1; i >= 1; i--) v = add3(mv(eul(per[i] || [0, 0, 0]), v), sub3(J[i], J[i - 1]));
  const p = mv(eul(me.turn || [0, 0, 0]), mv(eul(per[0] || [0, 0, 0]), v));
  return sub3(p, A);
}

// plantBody(geo, pose, { turnY, which, extra }) -> a body `move` (world space) that keeps the chosen feet where
// they stand at rest: which = 'both' (their mean), 'R' or 'L'. turnY = the body's rest turn about y (-0.6 when
// staged). extra = [x, y, z] added (a lunge or a lift). Returns the pose with body.move set.
export function plantBody(geo, pose, { turnY = -0.6, which = 'both', extra = [0, 0, 0], lift = 0 } = {}) {
  const sides = which === 'both' ? ['R', 'L'] : [which];
  const off = sides.map((t) => ankleOffset(geo[t], pose[`leg${t}`])).reduce((a, o) => add3(a, o.map((v) => v / sides.length)), [0, 0, 0]);
  const w = mv(eul([0, turnY, 0]), off);
  const move = [-w[0] + extra[0], -w[1] + extra[1] + lift, -w[2] + extra[2]];
  return { ...pose, body: { ...(pose.body || {}), move } };
}
