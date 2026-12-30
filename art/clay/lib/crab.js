// crab.js: shared helpers for the upright winged crab body plan (Mi-Go).
// Pass the toolkit build() was given ({ sd, op, piece, onSurface, ... }) as the first argument where asked.
//
// Conventions (claygen): puppet units (~1 tall), standing on y = 0, facing +Z; the model's own right is
// -X (the near side in a right-facing sprite). Side s = -1 is right (R), s = +1 is left (L).
//
// The rig, so fighting clips can be keyed by part name:
//   body     pivot at the feet (0,0,0): pelvis and the segmented lower abdomen. Moves the whole fighter.
//   legR/L   children of body, pivots at the hips, bending (3 bones: hip, knee, hock). Digitigrade.
//   footR/L  children of the legs, pivots at the ankles (turn them back against a leg's swing).
//   midR/L   small dangling middle legs on the body (twitch only).
//   chest    child of body, pivot at the waist: thorax; hunch / lean / twist, squash for breathing.
//   head     child of chest, pivot at the neck: the convoluted antenna-covered head.
//   armR/L   children of chest, pivots at the shoulders, bending (3 bones) with grey pincers.
//   wingR/L  children of chest, pivots at the wing roots on the back, bending (3 bones).
// Attach points: Head, Core, Strike_L (right pincer), Strike_M (left pincer), Strike_H (right foot),
// Strike_E (right wing tip).

export const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
export const lerp3 = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
export const add3 = (a, b) => a.map((x, i) => x + b[i]);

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

// A curling path: starts at `base` heading along `dir`, curling toward `curlDir`, tighter toward the tip.
export function curlPath(base, dir, curlDir, { len = 0.3, k0 = 1, k1 = 12, n = 12 } = {}) {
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

// A jointed limb: tapered capsule segments through `pts` (radii `r`, one per point) with a knob at each inner
// joint, melted only a little (k) so every segment still reads as its own plate of shell.
export function jointedLimb({ sd, op }, pts, r, { k = 0.008, knob = 1.18 } = {}) {
  const parts = [];
  for (let i = 0; i < pts.length - 1; i++) parts.push(sd.capsule(pts[i], pts[i + 1], r[i], r[i + 1] * 0.92));
  for (let i = 1; i < pts.length - 1; i++) parts.push(sd.sphere(...pts[i], r[i] * knob));
  return op.blend(k, ...parts);
}

// Flat-bottom a shape at the floor (y = 0).
export const floorCut = ({ sd, op }, f) => op.intersect(f, sd.box(0, 0.6, 0, 2, 0.6, 2, 0.001));

// A digitigrade crab leg (bending part, pivot at the hip) and a clawed foot (child part at the ankle).
// o: side, hip, knee, hock, ankle, radii [hip, knee, hock, ankle], skin, claw colours, toes, mat, seed, detail.
export function crabLeg(kit, parent, o) {
  const { sd, op, piece } = kit;
  const s = o.side, tag = s < 0 ? 'R' : 'L';
  const leg = parent.part(`leg${tag}`, { at: o.hip }).bend({ bones: 3 });
  const r = o.r ?? [0.04, 0.032, 0.028, 0.024];
  let shape = jointedLimb(kit, [o.hip, o.knee, o.hock, o.ankle], r);
  // a fleshy thigh where it meets the hip
  shape = op.blend(0.02, shape, sd.ellipsoid(...lerp3(o.hip, o.knee, 0.35), r[0] * 1.2, r[0] * 1.3, r[0] * 1.15));
  leg.add(piece(shape, o.skin, { seed: o.seed ?? 1, detail: o.detail ?? 65, lumps: 0.7, dents: 1, material: o.mat }));

  const foot = leg.part(`foot${tag}`, { at: o.ankle });
  const [ax, , az] = o.ankle;
  const pad = [ax, 0.03, az + 0.03];
  let footShape = op.blend(0.012, sd.capsule(o.ankle, pad, r[3], 0.03), sd.ellipsoid(pad[0], pad[1], pad[2], 0.04, 0.028, 0.045));
  const nToes = o.toes ?? 3, toeLen = o.toeLen ?? 0.06, claws = [];
  let tip = null;
  for (let i = 0; i < nToes; i++) {
    const a = (i - (nToes - 1) / 2) * 0.55;
    const dir = [Math.sin(a), 0, Math.cos(a)];
    const base = [pad[0] + dir[0] * 0.02, 0.028, pad[2] + dir[2] * 0.03];
    const end = [base[0] + dir[0] * toeLen, 0.024, base[2] + dir[2] * toeLen];
    footShape = op.blend(0.01, footShape, sd.capsule(base, end, 0.02, 0.017), sd.sphere(...lerp3(base, end, 0.5), 0.021));
    const cb = [end[0] + dir[0] * 0.008, 0.024, end[2] + dir[2] * 0.008];
    const ct = [cb[0] + dir[0] * 0.045, 0.004, cb[2] + dir[2] * 0.045];
    claws.push(sd.coil([cb, [cb[0] + dir[0] * 0.03, 0.022, cb[2] + dir[2] * 0.03], ct], 0.016, 0.004));
    if (i === Math.floor(nToes / 2)) tip = ct;
  }
  // a back spur
  const hb = [pad[0], 0.03, pad[2] - 0.035];
  claws.push(sd.coil([hb, [hb[0], 0.02, hb[2] - 0.025], [hb[0], 0.005, hb[2] - 0.04]], 0.014, 0.004));
  foot.add(piece(floorCut(kit, footShape), o.skin, { seed: (o.seed ?? 1) + 50, detail: o.footDetail ?? 64, floor: 0, lumps: 0.6, material: o.mat }));
  foot.add(piece(floorCut(kit, op.union(...claws)), o.claw, { seed: (o.seed ?? 1) + 60, detail: o.clawDetail ?? 120, floor: 0, lumps: 0.3, dents: 0.3, material: o.clawMat ?? o.mat }));
  return { leg, foot, tip };
}

// A thin jointed arm ending in a grey pincer (bending part, pivot at the shoulder). The pincer points along
// `aim` from the wrist; `open` (radians) parts its fingers. Returns { arm, tip }.
export function pincerArm(kit, parent, o) {
  const { sd, op, piece } = kit;
  const s = o.side, tag = s < 0 ? 'R' : 'L';
  const arm = parent.part(`arm${tag}`, { at: o.shoulder }).bend({ bones: 3 });
  const r = o.r ?? [0.032, 0.026, 0.022];
  arm.add(piece(jointedLimb(kit, [o.shoulder, o.elbow, o.wrist], r), o.skin, { seed: o.seed ?? 1, detail: o.detail ?? 70, lumps: 0.7, dents: 1, material: o.mat }));
  // the claw: a swollen palm and two curved fingers (fixed upper, movable lower)
  const u = norm(o.aim), up = [0, 1, 0];
  const side = norm([u[1] * up[2] - u[2] * up[1], u[2] * up[0] - u[0] * up[2], u[0] * up[1] - u[1] * up[0]]);
  const vUp = norm([side[1] * u[2] - side[2] * u[1], side[2] * u[0] - side[0] * u[2], side[0] * u[1] - side[1] * u[0]]);
  const at = (a, b, c) => [0, 1, 2].map((j) => o.wrist[j] + u[j] * a + vUp[j] * b + side[j] * c);
  const L = o.size ?? 1;
  let palm = op.blend(0.015,
    sd.capsule(at(-0.01 * L, 0, 0), at(0.05 * L, 0.004 * L, 0), 0.03 * L, 0.036 * L),
    sd.ellipsoid(...at(0.04 * L, 0.004 * L, 0), 0.034 * L, 0.032 * L, 0.026 * L));
  const open = o.open ?? 0.35;
  const finger = (dirSign) => {                 // bows out from the palm and hooks back in to meet its partner
    const pts = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      pts.push(at((0.055 + 0.13 * t) * L, dirSign * (0.012 + open * 0.1 * Math.sin(Math.PI * t * 0.92)) * L, 0));
    }
    return pts;
  };
  const upper = finger(1), lower = finger(-1);
  const fingers = op.union(sd.coil(upper, 0.028 * L, 0.006 * L), sd.coil(lower, 0.023 * L, 0.005 * L));
  // ridges pressed on the palm
  const ridges = [];
  for (const b of [-0.5, 0.5]) ridges.push(sd.capsule(at(0.01 * L, 0.035 * L, b * 0.03 * L), at(0.07 * L, 0.03 * L, b * 0.03 * L), 0.007 * L));
  palm = op.blend(0.006, palm, ...ridges);
  arm.add(piece(op.blend(0.012, palm, fingers), o.claw, { seed: (o.seed ?? 1) + 5, detail: o.clawDetail ?? 85, lumps: 0.5, dents: 0.8, material: o.clawMat ?? o.mat }));
  const tip = lerp3(upper[8], lower[8], 0.5);
  return { arm, tip, at };
}

// A flat slab of clay in the XY plane (z = 0) with the outline `poly` ([[x, y], ...]), half-thickness t and
// rounded edges r: wing membranes.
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

// A bat-like membrane wing (bending part, pivot at the root on the back). Drawn in a local (u out, v up) plane,
// swept back by `sweep` about Y and tipped out by `lift` about Z. Returns { wing, tip }.
export function membraneWing(kit, parent, o) {
  const { sd, op, piece } = kit;
  const s = o.side, tag = s < 0 ? 'R' : 'L';
  const ROOT = [Math.abs(o.root[0]), o.root[1], o.root[2]];
  const { sweep = 0.9, lift = 0.15 } = o;
  const K = o.knuckle ?? [0.1, 0.27], tips = o.tips ?? [[0.36, 0.1], [0.27, -0.03], [0.13, -0.06]];
  const poly = [[0, -0.02], [0.02, 0.12], K, ...tips];
  let mem = slab(poly, o.t ?? 0.022, 0.009);
  // scallops between finger tips
  const edge = [...tips, [0, -0.02]];
  for (let i = 0; i < edge.length - 1; i++) {
    const a = edge[i], b = edge[i + 1];
    const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let d = [-(b[1] - a[1]), b[0] - a[0]]; const l = Math.hypot(...d); d = d.map((x) => x / l);
    // outward normal: away from the knuckle
    if ((m[0] - K[0]) * d[0] + (m[1] - K[1]) * d[1] < 0) d = d.map((x) => -x);
    mem = op.carve(0.01, mem, sd.sphere(m[0] + d[0] * L * 0.26, m[1] + d[1] * L * 0.26, 0, L * 0.5));
  }
  const p3 = (q, w = 0) => [q[0], q[1], w];
  const bones = op.union(
    sd.coil([p3([0, -0.02]), p3([0.03, 0.14], 0.005), p3(K, 0.004)], 0.028, 0.02),
    ...tips.map((F) => sd.coil([p3(K, 0.004), p3([(K[0] + F[0]) / 2 + 0.01, (K[1] + F[1]) / 2 + 0.015], 0.008), p3(F, 0.004)], 0.02, 0.015)));
  const knob = sd.sphere(K[0], K[1] + 0.01, 0.004, 0.028);
  const xf = (f) => {
    let g = op.rotateY(op.rotateZ(f, lift), sweep);
    g = op.move(g, ROOT[0], ROOT[1], ROOT[2]);
    return s < 0 ? op.mirrorX(g) : g;
  };
  const place = (q) => {
    const cz = Math.cos(lift), sz = Math.sin(lift);
    let x = cz * q[0] - sz * q[1], y = sz * q[0] + cz * q[1], z = q[2] || 0;
    const cy = Math.cos(sweep), sy = Math.sin(sweep);
    const x2 = cy * x + sy * z, z2 = -sy * x + cy * z;
    return [s * (x2 + ROOT[0]), y + ROOT[1], z2 + ROOT[2]];
  };
  const wing = parent.part(`wing${tag}`, { at: [s * ROOT[0], ROOT[1], ROOT[2]] }).bend({ bones: 3 });
  wing.add(piece(xf(mem), o.membrane, { seed: (o.seed ?? 1), detail: o.detail ?? 46, lumps: 0.5, dents: 1, material: o.mat }));
  wing.add(piece(xf(op.union(bones, knob)), o.bone, { seed: (o.seed ?? 1) + 1, detail: o.boneDetail ?? 72, lumps: 0.6, material: o.mat }));
  return { wing, tip: place(tips[0]), knuckle: place(K) };
}

// Pose helpers -------------------------------------------------------------------------------------------

// Merge pose objects part by part (later ones win per key).
export function mergePose(...ps) {
  const out = {};
  for (const p of ps) for (const [part, v] of Object.entries(p || {})) out[part] = { ...(out[part] || {}), ...v };
  return out;
}

// A breathing idle that closes: rest -> breathe (held a beat) -> rest, over `frames` at `fps` (8: a 2.5 s breath).
export function idleClip(frames = 20, pose = 'breathe', mid = null, fps = 8) {
  const top = Math.round(frames * 0.45), hold = Math.round(frames * 0.6);
  if (!mid) return { loop: true, fps, keys: [[0, 'rest'], [top, pose], [hold, pose], [frames, 'rest']] };
  return { loop: true, fps, keys: [[0, 'rest'], [Math.round(frames * 0.25), mid], [top, pose], [hold, pose], [Math.round(frames * 0.8), mid], [frames, 'rest']] };
}

// ---- Planting the feet (animation pass) ----------------------------------------------------------------
// The legs bend as claygen's bone chains do: `bones` straight segments from the hip toward the leg's farthest
// clay (≈ the ankle), the foot hanging from the last bone at the ankle. ankleCrab() works out where a pose puts
// the ankle (in the body's frame, relative to rest); plantCrab() turns that into a body `move` (world space)
// that keeps the chosen feet where they stand at rest, and turns the feet to keep their soles flat.
const sub3 = (a, b) => a.map((x, i) => x - b[i]);
function rotX(a, v) { const c = Math.cos(a), s = Math.sin(a); return [v[0], c * v[1] - s * v[2], s * v[1] + c * v[2]]; }
function rotY(a, v) { const c = Math.cos(a), s = Math.sin(a); return [c * v[0] + s * v[2], v[1], -s * v[0] + c * v[2]]; }
function rotZ(a, v) { const c = Math.cos(a), s = Math.sin(a); return [c * v[0] - s * v[1], s * v[0] + c * v[1], v[2]]; }
// three.js 'XYZ' Euler applied to a vector: Z first, then Y, then X.
export const eulerApply = (e, v) => rotX(e[0], rotY(e[1], rotZ(e[2], v)));

export function ankleCrab(g, me = {}, N = 3) {
  const A = sub3(g.ankle, g.hip), L = Math.hypot(...A), dir = A.map((v) => v / L);
  const seg = (L + (g.rAnkle ?? 0.023)) / N;
  const b = me.bend || [0, 0, 0], per = Array.isArray(b[0]) ? b : [];
  const even = Array.isArray(b[0]) ? [0, 0, 0] : b;
  const B = Array.from({ length: N }, (_, i) => [0, 1, 2].map((k) => even[k] / N + ((per[i] || [0, 0, 0])[k] ?? 0)));
  const J = dir.map((v) => v * seg);
  let p = sub3(A, J.map((v) => v * (N - 1)));                 // the ankle from the last joint
  for (let i = N - 1; i >= 1; i--) p = add3(J, eulerApply(B[i], p));
  p = eulerApply(B[0], p);
  p = eulerApply(me.turn || [0, 0, 0], p);
  return sub3(p, A);                                           // offset from the rest ankle, in the body frame
}

// geo: { R: { hip, ankle, rAnkle }, L: {...} }. o.which 'both' | 'R' | 'L'; o.extra [x,y,z] world; o.lift (y).
// o.turnY: the body's rest turn about y. o.flat: turn the feet so the soles stay level (default true, only for
// feet the pose doesn't turn itself).
export function plantCrab(geo, pose, { turnY = -0.6, which = 'both', extra = [0, 0, 0], lift = 0, flat = true } = {}) {
  const out = { ...pose };
  const bt = pose.body?.turn || [0, 0, 0];
  const bodyR = (v) => eulerApply([bt[0], turnY + bt[1], bt[2]], v);
  const sides = which === 'both' ? ['R', 'L'] : [which];
  let off = [0, 0, 0];
  for (const t of sides) {
    const g = geo[t];
    const rest = eulerApply([0, turnY, 0], g.ankle);
    const now = bodyR(add3(g.ankle, ankleCrab(g, pose[`leg${t}`])));
    off = add3(off, sub3(rest, now).map((v) => v / sides.length));
  }
  // no foot may sink below the floor: lift the body by the deepest one
  let sink = 0;
  for (const t of ['R', 'L']) {
    const g = geo[t];
    const y = bodyR(add3(g.ankle, ankleCrab(g, pose[`leg${t}`])))[1] + off[1] + extra[1] + lift;
    sink = Math.max(sink, g.ankle[1] - y);
  }
  if (sink < 1e-4) sink = 0;
  out.body = { ...(pose.body || {}), move: [off[0] + extra[0], off[1] + extra[1] + lift + sink, off[2] + extra[2]] };
  if (flat) for (const t of ['R', 'L']) {
    const leg = pose[`leg${t}`]; const foot = pose[`foot${t}`];
    if (foot?.turn) continue;
    const b = leg?.bend || [0, 0, 0];
    const bx = Array.isArray(b[0]) ? b.reduce((s, v) => s + v[0], 0) : b[0];
    const tx = (leg?.turn?.[0] ?? 0) + bx + bt[0];
    if (tx) out[`foot${t}`] = { ...(foot || {}), turn: [-tx, 0, 0] };
  }
  return out;
}

// A digitigrade crouch: the thigh swings forward (-k), the shin back (+2k), the hock forward again (-k), so the
// ankle comes up under the hip and the foot stays level. Plant it with plantCrab.
export const crabKnees = (tag, k) => ({ [`leg${tag}`]: { bend: [[-k, 0, 0], [2 * k, 0, 0], [-k, 0, 0]] } });

// ---- Turning a part in the screen's plane ------------------------------------------------------------------
// With the body staged at -0.6 about y, a turn about a part's own x no longer swings it in the sprite's plane.
// screenTurn(theta, parents, extra) gives the part turn ([x, y, z], three.js XYZ) that swings the part by theta
// about the world X axis (the sprite camera's line of sight: +theta swings back -> up -> forward), where
// `parents` is the list of the ancestors' full turns from the root down (e.g. [[0, -0.6, 0], chestTurn]) and
// `extra` a local turn applied first (the part's own rest offset, e.g. a fold).
const mat = (e) => {                                   // 3x3 of a three.js XYZ Euler (rows)
  const cols = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((v) => eulerApply(e, v));
  return [0, 1, 2].map((r) => cols.map((c) => c[r]));
};
const mmul = (A, B) => A.map((row) => [0, 1, 2].map((j) => row[0] * B[0][j] + row[1] * B[1][j] + row[2] * B[2][j]));
const mT = (A) => [0, 1, 2].map((i) => [0, 1, 2].map((j) => A[j][i]));
const toEuler = (m) => {                               // three.js setFromRotationMatrix, order XYZ
  const y = Math.asin(Math.max(-1, Math.min(1, m[0][2])));
  if (Math.abs(m[0][2]) < 0.9999999) return [Math.atan2(-m[1][2], m[2][2]), y, Math.atan2(-m[0][1], m[0][0])];
  return [Math.atan2(m[2][1], m[1][1]), y, 0];
};
export function screenTurn(theta, parents = [[0, -0.6, 0]], extra = [0, 0, 0]) {
  let C = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (const e of parents) C = mmul(C, mat(e));
  const R = mmul(mmul(mT(C), mat([theta, 0, 0])), mmul(C, mat(extra)));
  return toEuler(R).map((v) => Math.round(v * 1000) / 1000);
}
