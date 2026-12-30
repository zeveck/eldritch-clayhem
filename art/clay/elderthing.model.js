// "The Elder Thing in clay: a tall upright olive-grey barrel with five vertical ridges, on a five-armed starfish
//  base, five branching tendril arms round its shoulders, pleated fan wings at its sides and a violet starfish
//  head with yellow eyes on stalks; poised and watchful, 1.9 m."
// Eldritch Clayhem fighter. Strikers: L arm tendril (armR, its own right, -X: the near side in the game's
// sprites), M fan-wing edge (wingR), H starfish base stomp (legFR, front right base arm), E star-head (head).
// Game staging: body rest turn [0, -0.6, 0] (turned toward the sprite camera).
import { radial, radialPoses } from './lib/radial.js';

export const meta = { name: 'elderthing', reference: '../../design/mockups/elderthing.png', light: 'studio', backdrop: 0xeedcc0 };

export function build({ sd, op, piece, bead, root, onSurface }) {
  const R = radial({ sd, op, onSurface });
  const OLIVE = 0x8a9180, OLIVE_D = 0x777e6c, VIOLET = 0x8670b0, VIOLET_D = 0x6c5a98, ROSE = 0xaa6883, OCHRE = 0xd2c992;
  const EYE = 0xf2d24a, PUPIL = 0x1a1612;
  const MAT = { detail: 1.6, prints: 1, shine: 0.22, scale: 5, wax: 0.55, tint: 0.75 };
  const MEM = { ...MAT, shine: 0.3, tint: 0.9, wax: 0.7 };
  const above = (y) => sd.box(0, y + 1, 0, 2, 1, 2, 0.001);
  const ORIGIN = [0, 0, 0];

  // ---- body: the base hub, pivot at the floor; turned toward the sprite camera (game staging) ----
  const body = root.part('body', { turn: [0, -0.6, 0] });
  const hub = op.intersect(op.blend(0.04, sd.ellipsoid(0, 0.08, 0, 0.19, 0.12, 0.19), sd.cylinder(0, 0.1, 0, 0.14, 0.06, 0.04)), above(0));
  body.add(piece(hub, OLIVE_D, { seed: 3, detail: 24, floor: 0, lumps: 0.9, material: MAT }));

  // ---- legs: five starfish base arms (bending). legFR, front right (-X), is the H striker: the stomp ----
  const legs = [['legFR', -0.72], ['legFL', 0.54], ['legBL', 1.8], ['legB', 3.06], ['legBR', -1.98]];
  for (const [i, [name, yaw]] of legs.entries()) {
    const near = name === 'legFR';
    const L = R.baseArm({ len: near ? 0.4 : 0.37, r0: 0.075, r1: 0.04, arch: near ? 0.06 : 0.045 });
    const leg = body.part(name, { at: R.pt([0, 0.07, 0.07], yaw, ORIGIN) }).bend({ bones: 3 });
    leg.add(piece(op.intersect(R.place(L.arm, yaw, ORIGIN), above(0)), OLIVE_D, { seed: 10 + i, detail: 32, floor: 0, lumps: 0.9, material: MAT }));
    leg.add(piece(op.intersect(R.place(L.toe, yaw, ORIGIN), above(0)), OCHRE, { seed: 20 + i, detail: 80, floor: 0, lumps: 0.5, dents: 0.6, material: MAT }));
    if (near) leg.attach('Strike_H', R.pt(L.tip, yaw, ORIGIN));
  }

  // ---- torso: the tall ridged barrel, pivot at its bottom; leans forward a little, ready ----
  const torso = body.part('torso', { at: [0, 0.14, 0], turn: [0.05, 0, 0] });
  const ridgeYaws = [0.2, 1.457, 2.71, -2.31, -1.05];
  const B = R.barrel({ y0: 0.13, y1: 0.76, r: 0.17, bulge: 0.03, ridgeR: 0.028, yaws: ridgeYaws, wrinkles: [0.27, 0.38, 0.5, 0.61] });
  torso.add(piece(B.shape, OLIVE, { seed: 33, detail: 32, lumps: 0.8, dents: 1.5, material: MAT }));
  torso.attach('Core', [0, 0.45, 0.02]);

  // ---- wings: pleated fans in the furrows at the sides. wingR (-X) is the M striker: the fan-wing edge ----
  for (const [name, s, seed] of [['wingR', -1, 41], ['wingL', 1, 45]]) {
    const rootYaw = s * 1.68, outYaw = s * 1.95;
    const at = R.pt([0, 0, 0.18], rootYaw, [0, 0.5, 0]);
    const W = R.fanWing({ len: 0.36, a0: -1.25, a1: 0.3, ribs: 6, th: 0.032, scallop: 0.045 });
    const wing = torso.part(name, { at }).bend({ bones: 3 });
    wing.add(piece(R.place(W.membrane, outYaw, at), ROSE, { seed, detail: 60, lumps: 0.5, dents: 0.5, material: MEM }));
    if (s < 0) wing.attach('Strike_M', R.pt(W.tip, outYaw, at));
  }

  // ---- arms: five branching tendrils round the top of the barrel. armR (-X, front right) is the L striker ----
  // [name, shoulder yaw, arm yaw, path (local, out +Z), radius]
  const armSpecs = [
    ['armR', -1.05, -0.62, [[0, 0, -0.03], [0, 0.06, 0.09], [0, 0.08, 0.2], [0, 0.04, 0.3], [0, -0.03, 0.37]], 0.045],
    ['armF', 0.2, 0.75, [[0, 0, -0.03], [0, 0.05, 0.07], [0, 0.07, 0.15], [0, 0.02, 0.22], [0, -0.05, 0.26]], 0.04],
    ['armL', 1.457, 1.05, [[0, 0, -0.03], [0, 0.06, 0.08], [0, 0.07, 0.17], [0, 0.02, 0.25], [0, -0.05, 0.3]], 0.043],
    ['armBL', 2.71, 2.3, [[0, 0, -0.03], [0, 0.04, 0.08], [0, 0.04, 0.16], [0, -0.02, 0.22]], 0.038],
    ['armBR', -2.31, -2.2, [[0, 0, -0.03], [0, 0.04, 0.08], [0, 0.04, 0.16], [0, -0.02, 0.22]], 0.038],
  ];
  for (const [i, [name, sYaw, aYaw, path, r0]] of armSpecs.entries()) {
    const at = R.pt([0, 0, 0.2], sYaw, [0, 0.64, 0]);
    const T = R.tendril(path, r0, r0 * 0.66, { n: name === 'armR' ? 4 : 3, len: name === 'armR' ? 0.13 : 0.11, fr0: 0.021, fr1: 0.015, curl: 1.1, spread: 0.85 });
    const arm = torso.part(name, { at }).bend({ bones: 3 });
    arm.add(piece(R.place(T.arm, aYaw, at), OLIVE, { seed: 50 + i, detail: 48, lumps: 0.7, dents: 0.8, material: MAT }));
    arm.add(piece(R.place(T.fingers, aYaw, at), ROSE, { seed: 60 + i, detail: 70, lumps: 0.4, dents: 0.3, material: MAT }));
    if (name === 'armR') arm.attach('Strike_L', R.pt(T.tip, aYaw, at));
  }

  // ---- head (E striker): neck bulb and the violet star-head, tilted to face forward; eyes on stalks ----
  const head = torso.part('head', { at: [0, 0.73, 0], turn: [0.04, -0.12, 0.03] }).bend({ bones: 3 });
  const HC = [0, 0.87, 0.02], TILT = 0.48;
  const neck = op.blend(0.03, sd.ellipsoid(0, 0.775, 0, 0.12, 0.075, 0.12), sd.cylinder(0, 0.74, 0, 0.1, 0.03, 0.02));
  head.add(piece(neck, OLIVE, { seed: 71, detail: 40, lumps: 0.7, material: MAT }));
  const S = R.star({ R: 0.25, r0: 0.066, r1: 0.026, thick: 0.72 });
  const toHead = (f) => op.move(op.rotateX(f, TILT), ...HC);
  const hp = (p) => R.add(R.rotX(p, TILT), HC);
  head.add(piece(toHead(op.blend(0.02, S.shape, S.ridges)), VIOLET, { seed: 72, detail: 48, lumps: 0.6, dents: 0.8, material: MAT }));
  const n = R.rotX([0, 1, 0], TILT);
  const stalks = [], pupils = [];
  for (const t of S.tips) {
    const base = hp(R.add(t.tip, t.dir, -0.03));
    const up = R.norm(R.add(n, R.rotX(t.dir, TILT), 0.55));
    const top = R.add(base, up, 0.06);
    stalks.push(sd.capsule(base, top, 0.022, 0.018));
    const look = R.norm(R.add(R.rotX(t.dir, TILT), [0, 0.3, 0.6]));
    const eyeAt = R.add(top, up, 0.012);
    const front = t.dir[2] > 0;
    head.add(bead(eyeAt, 0.026, EYE, { eye: front }));
    pupils.push(sd.sphere(...R.add(eyeAt, look, 0.022), 0.011));
  }
  head.add(piece(op.union(...stalks), VIOLET_D, { seed: 73, detail: 64, lumps: 0.3, dents: 0.2, material: MAT }));
  head.add(piece(op.union(...pupils), PUPIL, { seed: 75, detail: 120, lumps: 0, dents: 0, ao: 0.3, material: { ...MAT, shine: 0.8, prints: 0, tint: 0.1 } }));
  // mouth tubes under the star's front
  const tubes = [];
  for (const a of [-0.62, 0, 0.62]) {
    const d = [Math.sin(a), 0, Math.cos(a)];
    const top = hp(R.add([0, -0.01, 0], d, 0.1)), bot = R.add(top, [d[0] * 0.02, -0.075, d[2] * 0.03], 1);
    tubes.push(op.carve(0.004, sd.capsule(top, bot, 0.019, 0.017), sd.sphere(...R.add(bot, [0, -1, 0], 0.012), 0.011)));
  }
  head.add(piece(op.union(...tubes), ROSE, { seed: 74, detail: 64, lumps: 0.3, dents: 0.2, material: MAT }));
  head.attach('Head', hp([0, 0.05, 0]));
  head.attach('Strike_E', hp([0, 0, 0.26]));

  // ---- poses ----
  // Staging: body rest turn [0, -0.6, 0], so the foe lies at body yaw about +0.6: strikes twist the torso (+y) and swing
  // strikers +y toward it; the head counter-turns (-y) on fast moves so the star and its eyes keep facing the camera.
  // The base hub never squashes (feet planted): the barrel `torso` squashes. Body `move` is world space (+z = screen right).
  const arms = armSpecs.map((a) => a[0]);
  const P = radialPoses({ arms, wings: [['wingR', -1], ['wingL', 1]] });
  const lift = (yaw, th) => [-th * Math.cos(yaw), 0, th * Math.sin(yaw)];   // turn that raises a tip pointing at yaw
  const AY = Object.fromEntries(armSpecs.map((x) => [x[0], x[2]]));
  const LY = { legFR: -0.72, legFL: 0.54, legBL: 1.8, legB: 3.06, legBR: -1.98 };
  const lb = (yaw, th) => [lift(yaw, th * 0.4), lift(yaw, th), lift(yaw, th * 0.6)];
  const PARTS = new Set(['body', 'torso', 'head', ...arms, ...Object.keys(LY), 'wingR', 'wingL']);
  // A pose from shorthand: t/sq torso turn/squash, hb/ht head bend/turn, arms/legs lift every tendril/base arm,
  // wR/wL wing turns (wingR z- / wingL z+ raises a wing), step/by body move, bt body turn; part names pass through.
  const pose = (o = {}) => {
    const r = {};
    const put = (n, k, v) => { (r[n] ||= {})[k] = v; };
    if (o.t) put('torso', 'turn', o.t);
    if (o.sq) put('torso', 'squash', o.sq);
    if (o.hb) put('head', 'bend', o.hb);
    if (o.ht) put('head', 'turn', o.ht);
    if (o.arms) for (const n of arms) put(n, 'bend', lb(AY[n], o.arms));
    if (o.legs) for (const n in LY) put(n, 'bend', lb(LY[n], o.legs));
    if (o.wR) put('wingR', 'turn', o.wR);
    if (o.wL) put('wingL', 'turn', o.wL);
    if (o.step || o.by) put('body', 'move', [0, o.by || 0, o.step || 0]);
    if (o.bt) put('body', 'turn', o.bt);
    for (const [k, v] of Object.entries(o)) if (PARTS.has(k)) r[k] = { ...(r[k] || {}), ...v };
    return r;
  };
  const leg = (n, th, y = 0, extra = {}) => ({ [n]: { turn: [0, y, 0], bend: lb(LY[n], th), ...extra } });
  // toward the foe, in the body's frame (yaw +0.6), for cheats that slide a part out
  const FW = (d) => [Math.sin(0.6) * d, 0, Math.cos(0.6) * d];
  // shared stances
  const CR = { t: [0.15, 0.15, 0], sq: 0.72, ht: [0, -0.15, 0], hb: [0.1, 0, 0], arms: -0.25, wR: [0, 0.15, 0.15], wL: [0, -0.15, -0.15] };
  const cr = (o = {}) => pose({ ...CR, ...o });
  const AIR = { legs: 0.5, wR: [0.3, -0.3, -0.45], wL: [0.3, 0.3, 0.45], arms: 0.25, sq: 1.02 };
  const air = (o = {}) => pose({ ...AIR, ...o });
  const reachR = (x, y, d = 0, b = [[-0.2, 0, 0], [-0.15, 0, 0], [0.05, 0, 0]]) => ({ armR: { turn: [x, y, 0], bend: b, move: d ? [0.01, 0, d] : [0, 0, 0] } });

  const poses = {
    ...P,
    // walk: a starfish shuffle (front arms reach, plant; back arms drag, plant)
    walkA: pose({ t: [0.1, 0.04, 0.03], sq: 1.03, ...leg('legFR', 0.3, 0.25), ...leg('legFL', 0.25, -0.1), armR: { bend: lb(AY.armR, 0.12) }, armL: { bend: lb(AY.armL, -0.1) }, wR: [0, 0, -0.08], wL: [0, 0, 0.08] }),
    walkB: pose({ t: [0.06, 0, 0], sq: 0.95, hb: [0.04, 0, 0], arms: -0.05 }),
    walkC: pose({ t: [0.02, -0.04, -0.03], sq: 1.03, ...leg('legBL', 0.3, -0.2), ...leg('legB', 0.25), ...leg('legBR', 0.3, 0.2), armR: { bend: lb(AY.armR, -0.1) }, armL: { bend: lb(AY.armL, 0.12) }, wR: [0, 0, 0.06], wL: [0, 0, -0.06] }),
    walkD: pose({ t: [0.06, 0, 0], sq: 0.95, hb: [0.04, 0, 0], arms: 0.05 }),
    // crouch
    cr0: pose({ t: [0.07, 0.06, 0], sq: 0.9, arms: -0.1 }),
    cr1: pose({ ...CR, sq: 0.78, t: [0.12, 0.12, 0] }),
    cr2: cr({ sq: 0.68, t: [0.18, 0.16, 0] }),
    crouch: cr(),
    // jump (in place)
    J0: pose({ t: [0.12, 0, 0], sq: 0.8, arms: -0.3, hb: [0.1, 0, 0], wR: [0, 0, 0.1], wL: [0, 0, -0.1] }),
    J1: pose({ t: [-0.05, 0, 0], sq: 1.15, legs: -0.6, arms: 0.3, wR: [0, 0, 0.45], wL: [0, 0, -0.45], hb: [-0.1, 0, 0] }),
    J2: pose({ sq: 1.08, legs: -0.3, arms: 0.35, wR: [0.2, -0.2, -0.5], wL: [0.2, 0.2, 0.5], hb: [-0.08, 0, 0] }),
    J3: air(),
    J4: pose({ sq: 1.05, legs: -0.2, arms: 0.4, wR: [0.3, -0.3, -0.7], wL: [0.3, 0.3, 0.7], hb: [-0.05, 0, 0] }),
    J5: pose({ sq: 1.08, legs: -0.45, arms: 0.45, wR: [0.3, -0.3, -0.8], wL: [0.3, 0.3, 0.8], hb: [-0.1, 0, 0] }),
    J6: pose({ t: [0.12, 0, 0], sq: 0.78, arms: -0.35, hb: [0.12, 0, 0], wR: [0, 0, 0.15], wL: [0, 0, -0.15] }),
    J7: pose({ t: [0.06, 0, 0], sq: 0.96, arms: -0.05 }),
    // dash: a low skimming glide
    D0: pose({ t: [-0.14, -0.05, 0], sq: 0.86, arms: 0.2, wR: [0, 0, -0.2], wL: [0, 0, 0.2] }),
    D1: pose({ t: [0.38, 0.15, 0], sq: 0.9, ht: [0, -0.15, 0], hb: [-0.2, 0, 0], arms: 0.2, wR: [0, -0.5, -0.2], wL: [0, 0.5, 0.2], ...leg('legFR', 0.15, 0.2), ...leg('legFL', 0.12) }),
    D2: pose({ t: [0.42, 0.15, 0], sq: 0.88, ht: [0, -0.15, 0], hb: [-0.22, 0, 0], arms: 0.3, wR: [0, -0.6, -0.1], wL: [0, 0.6, 0.1], ...leg('legFR', 0.18, 0.2), ...leg('legFL', 0.15) }),
    D3: pose({ t: [0.4, 0.12, 0], sq: 0.9, ht: [0, -0.12, 0], hb: [-0.2, 0, 0], arms: 0.25, wR: [0, -0.55, -0.25], wL: [0, 0.55, 0.25], ...leg('legFR', 0.12, 0.2), ...leg('legFL', 0.1) }),
    D4: pose({ t: [-0.18, 0, 0], sq: 0.88, hb: [0.15, 0, 0], arms: -0.25, wR: [0, 0, 0.1], wL: [0, 0, -0.1] }),
    D5: pose({ t: [0.03, 0, 0], sq: 0.97 }),
    // block: the near fan wing folds across the front as a shield
    B0: pose({ t: [-0.14, -0.12, 0], sq: 1.03, hb: [-0.2, 0, 0], arms: 0.15 }),
    B1: pose({ t: [-0.08, 0.3, 0], sq: 0.92, ht: [0, -0.3, 0], hb: [0.28, 0, 0], arms: -0.35, wR: [0, 1.6, 0], wL: [0, -1.6, 0] }),
    B2: pose({ t: [-0.09, 0.32, 0], sq: 0.91, ht: [0, -0.3, 0], hb: [0.3, 0, 0], arms: -0.38, wR: [0, 1.65, 0], wL: [0, -1.6, 0] }),
    // hit
    Hi0: pose({ t: [-0.35, -0.25, 0], sq: 1.05, hb: [-0.5, 0, 0], arms: 0.35, wR: [0, -0.2, -0.3], wL: [0, 0.2, 0.3] }),
    Hi1: pose({ t: [-0.42, -0.3, 0.05], sq: 1.02, hb: [-0.55, 0.1, 0], arms: 0.55, wR: [0, -0.3, -0.45], wL: [0, 0.3, 0.45] }),
    Hi2: pose({ t: [0.12, 0.05, 0], sq: 0.93, hb: [0.15, 0, 0], arms: -0.2 }),
    Hi3: pose({ t: [-0.03, 0, 0], sq: 0.99 }),
    // victory: proud and scholarly, wings spread, tendrils raised in a star, looking about
    vA: pose({ t: [-0.08, 0, 0], sq: 1.06, arms: 0.7, wR: [0, -0.3, -0.55], wL: [0, 0.3, 0.55], hb: [-0.15, 0, 0], armR: { turn: [0, 0.6, 0], bend: lb(AY.armR, 0.3) } }),
    vL: pose({ t: [-0.1, 0.15, 0], sq: 1.08, arms: 0.85, wR: [0, -0.35, -0.7], wL: [0, 0.35, 0.6], hb: [-0.22, 0, 0], ht: [0, 0.45, 0], armR: { turn: [0, 0.6, 0], bend: lb(AY.armR, 0.3) } }),
    vB: pose({ t: [-0.05, 0, 0], sq: 1.04, arms: 0.6, wR: [0, -0.3, -0.5], wL: [0, 0.3, 0.5], hb: [0.12, 0, 0], armR: { turn: [0, 0.6, 0], bend: lb(AY.armR, 0.3) } }),
    vR: pose({ t: [-0.1, -0.15, 0], sq: 1.08, arms: 0.85, wR: [0, -0.35, -0.6], wL: [0, 0.35, 0.7], hb: [-0.22, 0, 0], ht: [0, -0.45, 0], armR: { turn: [0, 0.6, 0], bend: lb(AY.armR, 0.3) } }),

    // 5L: the near tendril lashes straight forward
    L0: pose({ t: [-0.03, -0.15, 0], sq: 0.98, ht: [0, 0.1, 0], armR: { turn: [0.1, -0.35, 0], bend: [0.3, 0, 0] } }),
    L1: pose({ t: [-0.05, -0.22, 0], sq: 0.96, ht: [0, 0.15, 0], armR: { turn: [0.15, -0.5, 0], bend: [0.45, 0, 0] }, arms: -0.05 }),
    L2: pose({ t: [0.1, 0.4, 0], sq: 1.0, ht: [0, -0.4, 0], ...reachR(-0.3, 1.05, 0.07) }),
    L3: pose({ t: [0.08, 0.34, 0], ht: [0, -0.32, 0], ...reachR(-0.25, 0.95, 0.05, [[-0.1, 0, 0], [-0.1, 0, 0], [0.1, 0, 0]]) }),
    L4: pose({ t: [0.03, 0.1, 0], ht: [0, -0.1, 0], armR: { turn: [-0.05, 0.3, 0], bend: [0.1, 0, 0] } }),
    // 5M: the near fan wing swings from the back round to the front, edge first; the barrel twists, the body steps in
    M0: pose({ t: [-0.02, -0.2, 0], ht: [0, 0.15, 0], wR: [0, -0.3, -0.2] }),
    M1: pose({ t: [-0.05, -0.35, 0], sq: 1.03, ht: [0, 0.25, 0], wR: [0, -0.45, -0.3], armR: { turn: [0, -0.2, 0] } }),
    M2: pose({ t: [0.03, 0.45, 0], step: 0.05, ht: [0, -0.35, 0], wR: [0, 0.8, -0.2], armR: { turn: [-0.2, -0.3, 0] } }),
    M3: pose({ t: [0.08, 1.1, 0], step: 0.1, ht: [0, -0.95, 0], wingR: { turn: [0, 1.45, 0], bend: [0, 0.1, 0], move: [0.02, 0, 0.1] }, armR: { turn: [-0.3, -0.7, 0] } }),
    M4: pose({ t: [0.08, 1.15, 0], step: 0.1, ht: [0, -0.98, 0], wingR: { turn: [0, 1.5, 0], bend: [0, 0.15, 0], move: [0.02, 0, 0.09] }, armR: { turn: [-0.3, -0.7, 0] } }),
    M5: pose({ t: [0.04, 0.5, 0], step: 0.06, ht: [0, -0.4, 0], wingR: { turn: [0, 0.9, 0], move: [0, 0, 0.03] }, armR: { turn: [-0.1, -0.3, 0] } }),
    M6: pose({ t: [0.02, 0.06, 0], step: 0.02, wR: [0, 0.2, 0] }),
    // 5H: the front base arm lifts high and stamps down and forward
    H0: pose({ t: [-0.04, 0, 0.04], sq: 1.02, ...leg('legFR', 0.1, 0.2) }),
    H1: pose({ t: [-0.08, 0.05, 0.06], sq: 1.05, ...leg('legFR', 0.3, 0.55), ...leg('legFL', 0, 0.35), arms: 0.15 }),
    H2: pose({ t: [-0.1, 0.1, 0.08], sq: 1.06, ...leg('legFR', 0.45, 0.9), ...leg('legFL', 0, 0.45), arms: 0.3, wR: [0, 0, -0.2] }),
    H3: pose({ t: [-0.12, 0.12, 0.09], sq: 1.07, ...leg('legFR', 0.55, 1.0), ...leg('legFL', 0, 0.45), arms: 0.35, wR: [0, 0, -0.25] }),
    H4: pose({ t: [0.16, 0.25, 0], sq: 0.86, ht: [0, -0.25, 0], hb: [0.1, 0, 0], legFR: { turn: [0, 1.1, 0], bend: [lift(0.38, 0.06), lift(0.38, -0.06), lift(0.38, 0.02)], move: FW(0.07) }, ...leg('legFL', 0, 0.45), arms: -0.2, wR: [0, 0, 0.1] }),
    H5: pose({ t: [0.14, 0.24, 0], sq: 0.89, ht: [0, -0.24, 0], hb: [0.08, 0, 0], legFR: { turn: [0, 1.1, 0], bend: [lift(0.38, 0.05), lift(0.38, -0.05), lift(0.38, 0.02)], move: FW(0.07) }, ...leg('legFL', 0, 0.45), arms: -0.15 }),
    H6: pose({ t: [0.06, 0.12, 0], sq: 0.97, ht: [0, -0.1, 0], legFR: { turn: [0, 0.8, 0], bend: lb(0.08, 0.12), move: FW(0.04) }, ...leg('legFL', 0, 0.25) }),
    H7: pose({ t: [0.02, 0.05, 0], sq: 1.01, ...leg('legFR', 0.06, 0.35), ...leg('legFL', 0, 0.1) }),
    H8: pose({ sq: 0.99, ...leg('legFR', 0, 0.08) }),
    // 5E: the barrel rears tall, then pitches over: an overhead headbutt with the star-head
    E0: pose({ t: [-0.05, 0, 0], sq: 1.02, hb: [-0.1, 0, 0] }),
    E1: pose({ t: [-0.12, 0.08, 0], sq: 1.06, hb: [-0.25, 0, 0], arms: 0.15 }),
    E2: pose({ t: [-0.18, 0.14, 0], sq: 1.1, hb: [-0.4, 0, 0], arms: 0.3, wR: [0, -0.1, -0.2], wL: [0, 0.1, 0.2] }),
    E3: pose({ t: [-0.22, 0.18, 0], sq: 1.12, hb: [-0.5, 0, 0], arms: 0.4, wR: [0, -0.15, -0.3], wL: [0, 0.15, 0.3] }),
    E4: pose({ t: [-0.21, 0.2, 0], sq: 1.13, hb: [-0.52, 0.04, 0], arms: 0.42, wR: [0, -0.15, -0.32], wL: [0, 0.15, 0.32] }),
    E5: pose({ t: [0.48, 0.35, 0], sq: 0.95, step: 0.08, hb: [0.65, 0, 0], ht: [0, -0.15, 0], arms: 0.3, wR: [0, -0.4, -0.1], wL: [0, 0.4, 0.1] }),
    E6: pose({ t: [0.46, 0.34, 0], sq: 0.96, step: 0.08, hb: [0.62, 0.03, 0], ht: [0, -0.15, 0], arms: 0.25, wR: [0, -0.4, -0.05], wL: [0, 0.4, 0.05] }),
    E7: pose({ t: [0.26, 0.2, 0], sq: 0.98, step: 0.05, hb: [0.3, 0, 0], arms: 0.1 }),
    E8: pose({ t: [0.1, 0.08, 0], sq: 1.01, step: 0.02, hb: [0.1, 0, 0] }),
    E9: pose({ t: [0.02, 0.02, 0], sq: 0.99 }),
    // 2L: low tendril jab along the floor, from the crouch
    CL0: cr({ armR: { turn: [0.1, -0.35, 0], bend: [0.35, 0, 0] } }),
    CL1: cr({ t: [0.12, 0.05, 0], armR: { turn: [0.15, -0.5, 0], bend: [0.45, 0, 0] } }),
    CL2: cr({ t: [0.22, 0.4, 0], ht: [0, -0.4, 0], ...reachR(0.25, 1.05, 0.08, [[0.05, 0, 0], [-0.05, 0, 0], [0.05, 0, 0]]) }),
    CL3: cr({ t: [0.2, 0.34, 0], ht: [0, -0.32, 0], ...reachR(0.22, 0.95, 0.06, [[0.05, 0, 0], [0, 0, 0], [0.1, 0, 0]]) }),
    CL4: cr({ t: [0.16, 0.2, 0], ht: [0, -0.2, 0], armR: { turn: [0.1, 0.3, 0], bend: [0.1, 0, 0] } }),
    // 2H: low sweep with the front base arm, from the crouch
    CH0: cr({ ...leg('legFR', 0.08, -0.25) }),
    CH1: cr({ t: [0.12, -0.1, 0], ...leg('legFR', 0.14, -0.5) }),
    CH2: cr({ t: [0.1, -0.15, 0], ...leg('legFR', 0.15, -0.55) }),
    CH3: cr({ t: [0.15, 0.15, 0], ...leg('legFR', 0.1, 0.4), ...leg('legFL', 0, 0.3) }),
    CH4: cr({ t: [0.2, 0.32, 0], sq: 0.7, ht: [0, -0.3, 0], legFR: { turn: [0, 1.2, 0], bend: lb(0.48, 0.05), move: FW(0.08) }, ...leg('legFL', 0.05, 0.5) }),
    CH5: cr({ t: [0.2, 0.38, 0], sq: 0.7, ht: [0, -0.35, 0], legFR: { turn: [0, 1.4, 0], bend: lb(0.68, 0.06), move: FW(0.08) }, ...leg('legFL', 0.05, 0.55) }),
    CH6: cr({ t: [0.17, 0.25, 0], ht: [0, -0.2, 0], legFR: { turn: [0, 0.8, 0], bend: lb(0.08, 0.06), move: FW(0.04) }, ...leg('legFL', 0, 0.3) }),
    CH7: cr({ ...leg('legFR', 0.04, 0.3) }),
    // jL: the tendril jabs down and forward in the air
    AL1: air({ t: [-0.05, -0.15, 0], armR: { turn: [-0.2, -0.4, 0], bend: [0.4, 0, 0] } }),
    AL2: air({ t: [0.12, 0.4, 0], ht: [0, -0.4, 0], ...reachR(0.35, 1.05, 0.07) }),
    AL3: air({ t: [0.1, 0.34, 0], ht: [0, -0.32, 0], ...reachR(0.3, 0.95, 0.05) }),
    // jH: the starfish base stamps down and forward in the air, the front base arm leading
    AH1: air({ t: [-0.12, 0, 0], sq: 1.05, legs: 0.65 }),
    AH2: air({ t: [-0.16, 0.05, 0], sq: 1.07, legs: 0.75, wR: [0.3, -0.3, -0.7], wL: [0.3, 0.3, 0.7] }),
    AH3: air({ t: [0.22, 0.2, 0], sq: 0.95, ht: [0, -0.2, 0], legs: -0.35, legFR: { turn: [0, 1.0, 0], bend: lb(0.28, -0.35), move: FW(0.06) }, ...leg('legFL', -0.3, 0.4), wR: [0, 0, 0.2], wL: [0, 0, -0.2] }),
    AH4: air({ t: [0.2, 0.2, 0], sq: 0.96, ht: [0, -0.2, 0], legs: -0.32, legFR: { turn: [0, 1.0, 0], bend: lb(0.28, -0.32), move: FW(0.06) }, ...leg('legFL', -0.28, 0.4), wR: [0, 0, 0.15], wL: [0, 0, -0.15] }),
    AH5: air({ t: [0.08, 0.08, 0], legs: 0.1 }),
    // throw: both front tendrils grab, lift the foe, wings beat, swing round and fling
    T0: pose({ t: [0.02, 0.1, 0], ht: [0, -0.1, 0], armR: { turn: [-0.1, 0.4, 0], bend: [0.1, 0, 0] }, armF: { turn: [-0.1, -0.1, 0] } }),
    T1: pose({ t: [0.1, 0.4, 0], step: 0.04, ht: [0, -0.4, 0], ...reachR(-0.25, 1.0, 0.06, [[-0.1, 0, 0], [0.1, 0, 0], [0.35, 0, 0]]), armF: { turn: [-0.15, -0.3, 0], bend: [0.2, 0, 0] } }),
    T2: pose({ t: [0.02, 0.25, 0], step: 0.02, ht: [0, -0.25, 0], armR: { turn: [-0.45, 0.7, 0], bend: [0.3, 0, 0], move: [0, 0, 0.03] }, armF: { turn: [-0.3, -0.2, 0], bend: [0.3, 0, 0] } }),
    T3: pose({ t: [-0.06, 0.2, 0], sq: 1.04, ht: [0, -0.2, 0], armR: { turn: [-0.8, 0.8, 0], bend: [0.25, 0, 0], move: [0, 0, 0.03] }, armF: { turn: [-0.6, -0.2, 0], bend: [0.25, 0, 0] } }),
    T4: pose({ t: [-0.12, 0.1, 0], sq: 1.08, ht: [0, -0.1, 0], armR: { turn: [-1.1, 0.7, 0], bend: [0.2, 0, 0], move: [0, 0.03, 0.03] }, armF: { turn: [-0.85, -0.2, 0], bend: [0.2, 0, 0] }, wR: [0, -0.2, -0.5], wL: [0, 0.2, 0.5] }),
    T5: pose({ t: [-0.1, -0.25, 0], sq: 1.06, ht: [0, 0.2, 0], armR: { turn: [-1.1, 0.2, 0], bend: [0.2, 0, 0], move: [0, 0.03, 0.02] }, armF: { turn: [-0.8, -0.4, 0] }, wR: [0, -0.1, 0.3], wL: [0, 0.1, -0.3] }),
    T6: pose({ t: [-0.08, -0.4, 0], sq: 1.04, ht: [0, 0.3, 0], armR: { turn: [-1.0, -0.2, 0], bend: [0.2, 0, 0], move: [0, 0.02, 0] }, armF: { turn: [-0.7, -0.5, 0] }, wR: [0, -0.2, -0.3], wL: [0, 0.2, 0.3] }),
    T7: pose({ t: [0.08, 0.3, 0], sq: 1.0, ht: [0, -0.3, 0], armR: { turn: [-0.9, 1.0, 0], bend: [0, 0, 0], move: [0, 0.02, 0.04] }, armF: { turn: [-0.6, 0, 0] } }),
    T8: pose({ t: [0.14, 0.55, 0], sq: 0.96, step: 0.03, ht: [0, -0.5, 0], armR: { turn: [-0.55, 1.3, 0], bend: [-0.25, 0, 0], move: [0.01, 0.01, 0.07] }, armF: { turn: [-0.4, 0.2, 0], bend: [-0.2, 0, 0] }, wR: [0, 0, 0.15], wL: [0, 0, -0.15] }),
    T9: pose({ t: [0.04, 0.12, 0], sq: 0.99, ht: [0, -0.1, 0], armR: { turn: [-0.1, 0.3, 0] } }),
    // special1 Star-Head Flare: gather (tendrils curl round the head, star tips back), then thrust the star at the foe
    F0: pose({ t: [-0.08, -0.1, 0], sq: 0.96, hb: [-0.2, 0, 0], arms: 0.15 }),
    F1: pose({ t: [-0.12, -0.15, 0], sq: 0.92, hb: [-0.35, 0, 0], ht: [0, 0.1, 0], arms: 0.55, ...Object.fromEntries(arms.map((n) => [n, { bend: [...lb(AY[n], 0.55).slice(0, 2), [0.6, 0, 0]] }])) }),
    F2: pose({ t: [-0.14, -0.15, 0], sq: 0.9, hb: [-0.45, 0, 0], ht: [0, 0.12, 0], ...Object.fromEntries(arms.map((n) => [n, { bend: [...lb(AY[n], 0.65).slice(0, 2), [0.8, 0, 0]] }])) }),
    F3: pose({ t: [-0.15, -0.16, 0], sq: 0.89, hb: [-0.5, 0.03, 0], ht: [0, 0.12, 0], ...Object.fromEntries(arms.map((n) => [n, { bend: [...lb(AY[n], 0.7).slice(0, 2), [0.85, 0, 0]] }])) }),
    F4: pose({ t: [0.22, 0.35, 0], sq: 1.08, step: 0.04, hb: [0.6, 0, 0], ht: [0, -0.25, 0], arms: 0.6, wR: [0, -0.3, -0.5], wL: [0, 0.3, 0.5] }),
    F5: pose({ t: [0.2, 0.33, 0], sq: 1.07, step: 0.04, hb: [0.56, 0.03, 0], ht: [0, -0.25, 0], arms: 0.55, wR: [0, -0.3, -0.45], wL: [0, 0.3, 0.45] }),
    F6: pose({ t: [0.1, 0.2, 0], sq: 1.02, step: 0.02, hb: [0.3, 0, 0], ht: [0, -0.12, 0], arms: 0.3 }),
    F7: pose({ t: [0.02, 0.08, 0], sq: 0.96, hb: [0.1, 0, 0], arms: 0.05 }),
    F8: pose({ t: [0.04, 0.02, 0], sq: 1.01 }),
    // special2 Fan Gust: both fan wings open back, then snap forward together; a second smaller beat
    G0: pose({ t: [-0.06, -0.22, 0], sq: 1.02, ht: [0, 0.15, 0], wR: [0, -0.5, -0.3], wL: [0, 0.5, 0.3] }),
    G1: pose({ t: [-0.1, -0.32, 0], sq: 1.05, ht: [0, 0.22, 0], wR: [0, -0.7, -0.45], wL: [0, 0.7, 0.45], arms: 0.2 }),
    G2: pose({ t: [-0.11, -0.34, 0], sq: 1.06, ht: [0, 0.24, 0], wR: [0, -0.75, -0.5], wL: [0, 0.75, 0.5], arms: 0.25 }),
    G3: pose({ t: [0.1, 1.05, 0], sq: 0.96, step: 0.06, ht: [0, -0.9, 0], wingR: { turn: [0, 1.5, 0], bend: [0, 0.1, 0], move: [0.02, 0, 0.1] }, wingL: { turn: [0, -0.6, 0.3] }, armR: { turn: [-0.3, -0.7, 0] }, arms: -0.1 }),
    G4: pose({ t: [0.06, 0.6, 0], sq: 1.0, step: 0.05, ht: [0, -0.5, 0], wingR: { turn: [0, 0.9, -0.25] }, wingL: { turn: [0, -0.2, 0.4] }, armR: { turn: [-0.3, -0.5, 0] } }),
    G5: pose({ t: [0.1, 1.0, 0], sq: 0.97, step: 0.06, ht: [0, -0.85, 0], wingR: { turn: [0, 1.4, 0], bend: [0, 0.05, 0], move: [0.02, 0, 0.08] }, wingL: { turn: [0, -0.55, 0.25] }, armR: { turn: [-0.3, -0.7, 0] } }),
    G6: pose({ t: [0.05, 0.4, 0], step: 0.03, ht: [0, -0.3, 0], wR: [0, 1.0, 0], wL: [0, -0.6, 0] }),
    G7: pose({ t: [0.02, 0.12, 0], step: 0.01, sq: 0.97, wR: [0, 0.4, 0], wL: [0, -0.2, 0] }),
    // special3 Shoggoth Whistle: draws up tall, star tips back, two tendrils to the mouth tubes, whistles
    W0: pose({ t: [-0.05, 0, 0], sq: 1.03, hb: [-0.1, 0, 0] }),
    W1: pose({ t: [-0.08, 0.05, 0], sq: 1.07, hb: [-0.25, 0, 0], armR: { turn: [-0.5, 0.7, 0], bend: [0.5, 0, 0] }, armF: { turn: [-0.4, -0.5, 0], bend: [0.5, 0, 0] } }),
    W2: pose({ t: [-0.1, 0.08, 0], sq: 1.1, hb: [-0.4, 0, 0], armR: { turn: [-0.75, 0.9, 0], bend: [0.7, 0, 0] }, armF: { turn: [-0.6, -0.6, 0], bend: [0.7, 0, 0] } }),
    W3: pose({ t: [-0.12, 0.08, 0], sq: 1.12, hb: [-0.5, 0, 0], armR: { turn: [-0.85, 0.95, 0], bend: [0.8, 0, 0] }, armF: { turn: [-0.7, -0.6, 0], bend: [0.8, 0, 0] }, wR: [0, 0, -0.15], wL: [0, 0, 0.15] }),
    W4: pose({ t: [-0.14, 0.08, 0.02], sq: 1.13, hb: [-0.58, 0, 0.04], armR: { turn: [-0.88, 0.95, 0], bend: [0.82, 0, 0] }, armF: { turn: [-0.72, -0.6, 0], bend: [0.82, 0, 0] }, wR: [0, -0.1, -0.35], wL: [0, 0.1, 0.35] }),
    W5: pose({ t: [-0.14, 0.08, -0.02], sq: 1.12, hb: [-0.56, 0, -0.03], armR: { turn: [-0.86, 0.95, 0], bend: [0.82, 0, 0] }, armF: { turn: [-0.7, -0.6, 0], bend: [0.82, 0, 0] }, wR: [0, -0.15, -0.2], wL: [0, 0.15, 0.2] }),
    W6: pose({ t: [-0.04, 0.05, 0], sq: 1.04, hb: [-0.2, 0, 0], ht: [0, -0.1, 0], armR: { turn: [-0.4, 0.5, 0], bend: [0.3, 0, 0] }, armF: { turn: [-0.3, -0.3, 0], bend: [0.3, 0, 0] } }),
    W7: pose({ t: [0.06, 0.02, 0], sq: 0.96, hb: [0.05, 0, 0] }),
    W8: pose({ t: [0.04, 0, 0], sq: 1.01 }),
    // madness "The Nameless City": rears tall, wings fan, tendrils spread in a star; then the star-head lunges
    Z0: pose({ t: [-0.04, 0, 0], sq: 1.03, hb: [-0.08, 0, 0], arms: 0.15 }),
    Z1: pose({ t: [-0.1, 0, 0], sq: 1.08, hb: [-0.22, 0, 0], arms: 0.45, wR: [0, -0.2, -0.4], wL: [0, 0.2, 0.4] }),
    Z2: pose({ t: [-0.16, 0.05, 0], sq: 1.12, hb: [-0.38, 0, 0], arms: 0.75, wR: [0, -0.3, -0.65], wL: [0, 0.3, 0.65], armR: { turn: [0, 0.6, 0], bend: lb(AY.armR, 0.3) } }),
    Z3: pose({ t: [-0.2, 0.08, 0], sq: 1.14, hb: [-0.48, 0.05, 0], arms: 0.85, wR: [0, -0.35, -0.75], wL: [0, 0.35, 0.75], armR: { turn: [0, 0.6, 0], bend: lb(AY.armR, 0.3) } }),
    Z4: pose({ t: [-0.2, 0.1, 0], sq: 1.15, hb: [-0.5, -0.05, 0], arms: 0.88, wR: [0, -0.38, -0.8], wL: [0, 0.38, 0.8], armR: { turn: [0, 0.6, 0], bend: lb(AY.armR, 0.3) } }),
    Z5: pose({ t: [0.5, 0.35, 0], sq: 0.94, step: 0.1, hb: [0.7, 0, 0], ht: [0, -0.15, 0], arms: -0.1, wR: [0, -0.5, -0.3], wL: [0, 0.5, 0.3], armR: { turn: [-0.2, 0.9, 0], bend: lb(AY.armR, 0.1) }, armF: { turn: [-0.3, 0, 0] } }),
    Z6: pose({ t: [0.48, 0.34, 0.02], sq: 0.95, step: 0.1, hb: [0.68, 0.04, 0], ht: [0, -0.15, 0], arms: -0.08, wR: [0, -0.5, -0.25], wL: [0, 0.5, 0.25], armR: { turn: [-0.2, 0.85, 0], bend: lb(AY.armR, 0.12) }, armF: { turn: [-0.3, 0, 0] } }),
    Z7: pose({ t: [0.3, 0.22, 0], sq: 0.98, step: 0.07, hb: [0.4, 0, 0], arms: 0.05, armR: { turn: [-0.1, 0.5, 0] } }),
    Z8: pose({ t: [0.15, 0.1, 0], sq: 1.02, step: 0.04, hb: [0.15, 0, 0] }),
    Z9: pose({ t: [0.04, 0.03, 0], sq: 0.97, step: 0.01, hb: [0.05, 0, 0] }),
    // horror "Frozen Aeons": draws up, peers, two tendrils open like calipers; then leans in and measures the victim
    X0: pose({ t: [-0.04, 0, 0], sq: 1.03, hb: [-0.05, 0, 0] }),
    X1: pose({ t: [-0.08, 0.1, 0], sq: 1.07, hb: [0.1, 0, 0], ht: [0, -0.1, 0], armR: { turn: [-0.6, 0.5, 0], bend: [0.2, 0, 0] }, armF: { turn: [-0.6, -0.2, 0] }, wR: [0, -0.2, -0.3], wL: [0, 0.2, 0.3] }),
    X2: pose({ t: [-0.12, 0.15, 0], sq: 1.1, hb: [0.18, 0, 0], ht: [0, -0.15, 0], armR: { turn: [-0.9, 0.6, 0], bend: [0.1, 0, 0] }, armF: { turn: [-0.9, -0.2, 0] }, wR: [0, -0.3, -0.5], wL: [0, 0.3, 0.5] }),
    X3: pose({ t: [-0.14, 0.18, 0], sq: 1.12, hb: [0.22, 0, 0], ht: [0, -0.18, 0], armR: { turn: [-1.0, 0.65, 0], bend: [0.05, 0, 0] }, armF: { turn: [-1.0, -0.25, 0] }, wR: [0, -0.35, -0.6], wL: [0, 0.35, 0.6] }),
    X4: pose({ t: [-0.13, 0.2, 0], sq: 1.12, hb: [0.24, 0.04, 0], ht: [0, -0.2, 0], armR: { turn: [-1.02, 0.68, 0], bend: [0.05, 0, 0] }, armF: { turn: [-1.02, -0.22, 0] }, wR: [0, -0.35, -0.62], wL: [0, 0.35, 0.62] }),
    X5: pose({ t: [0.3, 0.45, 0], sq: 1.0, step: 0.1, hb: [0.4, 0, 0], ht: [0, -0.3, 0], ...reachR(-0.2, 1.1, 0.08, [[-0.2, 0, 0], [-0.15, 0, 0], [0, 0, 0]]), armF: { turn: [-0.55, -0.05, 0], bend: [-0.15, 0, 0] }, wR: [0, -0.3, -0.4], wL: [0, 0.3, 0.4] }),
    X6: pose({ t: [0.3, 0.45, 0], sq: 1.0, step: 0.1, hb: [0.42, 0.03, 0], ht: [0, -0.3, 0], ...reachR(-0.28, 1.1, 0.08, [[-0.2, 0, 0], [-0.15, 0, 0], [0.1, 0, 0]]), armF: { turn: [-0.48, -0.05, 0], bend: [-0.05, 0, 0] }, wR: [0, -0.3, -0.42], wL: [0, 0.3, 0.42] }),
    X7: pose({ t: [0.31, 0.46, 0], sq: 1.0, step: 0.1, hb: [0.4, -0.03, 0], ht: [0, -0.3, 0], ...reachR(-0.2, 1.12, 0.08, [[-0.2, 0, 0], [-0.15, 0, 0], [0, 0, 0]]), armF: { turn: [-0.56, -0.05, 0], bend: [-0.15, 0, 0] }, wR: [0, -0.3, -0.4], wL: [0, 0.3, 0.4] }),
    X8: pose({ t: [0.15, 0.25, 0], sq: 1.02, step: 0.06, hb: [0.2, 0, 0], ht: [0, -0.15, 0], armR: { turn: [-0.2, 0.5, 0] }, armF: { turn: [-0.3, 0, 0] } }),
    X9: pose({ t: [0.05, 0.08, 0], sq: 0.97, step: 0.02, hb: [0.05, 0, 0] }),
    X10: pose({ t: [0.02, 0.02, 0], sq: 1.01 }),
    // knockdown: struck, tips over backward (screen left), thuds down, bounces, lies
    K0: pose({ t: [-0.4, -0.3, 0], sq: 1.06, hb: [-0.55, 0, 0], arms: 0.45, wR: [0, -0.2, -0.4], wL: [0, 0.2, 0.4] }),
    K1: pose({ bt: [-0.4, 0, 0], by: 0.02, t: [-0.3, -0.2, 0], hb: [-0.5, 0, 0], arms: 0.55, legs: 0.15, wR: [0, -0.2, -0.5], wL: [0, 0.2, 0.5] }),
    K2: pose({ bt: [-0.9, 0, 0], by: 0.06, step: -0.04, t: [-0.15, -0.1, 0], hb: [-0.4, 0, 0], arms: 0.6, legs: 0.2, wR: [0, 0.7, -0.1], wL: [0, -0.7, 0.1], armBL: { bend: lb(AY.armBL, 1.2) }, armBR: { turn: [0, 0.8, 0], bend: lb(AY.armBR, 1.6) }, armL: { bend: lb(AY.armL, 0.9) }, legB: { bend: lb(LY.legB, 1.1) }, legBL: { bend: lb(LY.legBL, 1.2) }, legBR: { bend: lb(LY.legBR, 1.2) } }),
    K3: pose({ bt: [-1.52, 0, 0], by: 0.13, step: -0.08, t: [0.05, 0, 0], sq: 0.92, hb: [0.15, 0, 0], arms: -0.3, legs: 0.1, wR: [0, 1.2, 0], wL: [0, -1.2, 0], armBL: { bend: lb(AY.armBL, 1.2) }, armBR: { turn: [0, 0.8, 0], bend: lb(AY.armBR, 1.6) }, armL: { bend: lb(AY.armL, 0.9) }, legB: { bend: lb(LY.legB, 1.1) }, legBL: { bend: lb(LY.legBL, 1.2) }, legBR: { bend: lb(LY.legBR, 1.2) } }),
    K4: pose({ bt: [-1.35, 0, 0], by: 0.16, step: -0.08, t: [-0.05, 0, 0], sq: 1.0, hb: [-0.1, 0, 0], arms: 0.2, legs: 0.25, wR: [0, 1.2, 0], wL: [0, -1.2, 0], armBL: { bend: lb(AY.armBL, 1.2) }, armBR: { turn: [0, 0.8, 0], bend: lb(AY.armBR, 1.6) }, armL: { bend: lb(AY.armL, 0.9) }, legB: { bend: lb(LY.legB, 1.1) }, legBL: { bend: lb(LY.legBL, 1.2) }, legBR: { bend: lb(LY.legBR, 1.2) } }),
    K5: pose({ bt: [-1.52, 0, 0], by: 0.13, step: -0.08, t: [0.06, 0, 0], sq: 0.94, hb: [0.2, 0, 0], arms: -0.35, legs: 0.05, wR: [0, 1.2, 0], wL: [0, -1.2, 0], armBL: { bend: lb(AY.armBL, 1.2) }, armBR: { turn: [0, 0.8, 0], bend: lb(AY.armBR, 1.6) }, armL: { bend: lb(AY.armL, 0.9) }, legB: { bend: lb(LY.legB, 1.1) }, legBL: { bend: lb(LY.legBL, 1.2) }, legBR: { bend: lb(LY.legBR, 1.2) } }),
    K6: pose({ bt: [-1.5, 0, 0], by: 0.13, step: -0.08, t: [0.05, 0, 0], sq: 0.95, hb: [0.25, 0, 0], arms: -0.45, legs: 0, wR: [0, 1.2, 0], wL: [0, -1.2, 0], armBL: { bend: lb(AY.armBL, 1.2) }, armBR: { turn: [0, 0.8, 0], bend: lb(AY.armBR, 1.6) }, armL: { bend: lb(AY.armL, 0.9) }, legB: { bend: lb(LY.legB, 1.1) }, legBL: { bend: lb(LY.legBL, 1.2) }, legBR: { bend: lb(LY.legBR, 1.2) } }),
    // intro: thawing from the ice
    I0: pose({ t: [0.2, 0, 0], sq: 0.72, hb: [0.5, 0, 0], arms: -0.6, ...Object.fromEntries(arms.map((n) => [n, { bend: [...lb(AY[n], -0.6).slice(0, 2), [0.9, 0, 0]] }])), wR: [0, 1.3, 0.1], wL: [0, -1.3, -0.1] }),
    I1: pose({ t: [0.2, 0.03, 0.04], sq: 0.73, hb: [0.48, 0, 0.04], ...Object.fromEntries(arms.map((n) => [n, { bend: [...lb(AY[n], -0.6).slice(0, 2), [0.9, 0, 0]] }])), wR: [0, 1.25, 0.1], wL: [0, -1.25, -0.1] }),
    I2: pose({ t: [0.15, 0, 0], sq: 0.8, hb: [0.25, 0, 0], ...Object.fromEntries(arms.map((n) => [n, { bend: [...lb(AY[n], -0.4).slice(0, 2), [0.6, 0, 0]] }])), wR: [0, 1.0, 0], wL: [0, -1.0, 0] }),
    I3: pose({ t: [0.1, 0, 0], sq: 0.86, hb: [-0.05, 0, 0], arms: -0.2, wR: [0, 0.6, 0], wL: [0, -0.6, 0] }),
    I4: pose({ t: [-0.08, 0, 0], sq: 1.1, hb: [-0.2, 0, 0], arms: 0.6, wR: [0, -0.3, -0.6], wL: [0, 0.3, 0.6], armR: { turn: [0, 0.6, 0], bend: lb(AY.armR, 0.3) } }),
    I5: pose({ t: [-0.12, 0, 0], sq: 1.15, hb: [-0.25, 0, 0], arms: 0.8, wR: [0, -0.35, -0.75], wL: [0, 0.35, 0.75], armR: { turn: [0, 0.6, 0], bend: lb(AY.armR, 0.3) } }),
    I6: pose({ t: [0.04, 0, 0], sq: 0.97, hb: [0.05, 0, 0], arms: 0.2, wR: [0, -0.1, -0.2], wL: [0, 0.1, 0.2] }),
    I7: pose({ t: [0, 0.1, 0], sq: 1.02, ht: [0, 0.5, 0], hb: [-0.05, 0, 0] }),
    I8: pose({ t: [0, -0.1, 0], sq: 1.02, ht: [0, -0.5, 0], hb: [-0.05, 0, 0] }),
  };
  const seq = (names) => ({ loop: false, keys: names.map((n, i) => [i, n]) });
  const clips = {
    // G1 core
    idle: { loop: true, fps: 8, keys: [[0, 'rest'], [8, 'inhale'], [14, 'exhale'], [20, 'rest']] },
    walk: { loop: true, keys: [[0, 'walkA'], [2, 'walkB'], [4, 'walkC'], [6, 'walkD'], [8, 'walkA']] },
    crouch: seq(['cr0', 'cr1', 'cr2', 'crouch']),
    jump: seq(['J0', 'J1', 'J2', 'J3', 'J4', 'J5', 'J6', 'J7']),
    dash: seq(['D0', 'D1', 'D2', 'D3', 'D4', 'D5']),
    block: seq(['B0', 'B1', 'B2']),
    hit: seq(['Hi0', 'Hi1', 'Hi2', 'Hi3']),
    victory: { loop: true, keys: [[0, 'vA'], [5, 'vL'], [10, 'vB'], [15, 'vR'], [20, 'vA']] },
    // G2 normals
    '5L': seq(['L0', 'L1', 'L2', 'L3', 'L4']),
    '5M': seq(['M0', 'M1', 'M2', 'M3', 'M4', 'M5', 'M6']),
    '5H': seq(['H0', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'H7', 'H8']),
    '5E': seq(['E0', 'E1', 'E2', 'E3', 'E4', 'E5', 'E6', 'E7', 'E8', 'E9']),
    '2L': seq(['CL0', 'CL1', 'CL2', 'CL3', 'CL4']),
    '2H': seq(['CH0', 'CH1', 'CH2', 'CH3', 'CH4', 'CH5', 'CH6', 'CH7', 'crouch']),
    jL: seq(['J3', 'AL1', 'AL2', 'AL3', 'J3']),
    jH: seq(['J3', 'AH1', 'AH2', 'AH3', 'AH4', 'AH5', 'J3']),
    throw: seq(['T0', 'T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9']),
    // G3 specials + madness
    special1: seq(['F0', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'exhale']),
    special2: seq(['G0', 'G1', 'G2', 'G3', 'G4', 'G5', 'G6', 'G7', 'exhale', 'rest']),
    special3: seq(['W0', 'W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'W7', 'W8', 'rest']),
    madness: seq(['Z0', 'Z1', 'Z2', 'Z3', 'Z4', 'Z5', 'Z6', 'Z7', 'Z8', 'Z9', 'exhale', 'rest']),
    // G4 wide
    knockdown: seq(['K0', 'K1', 'K2', 'K3', 'K4', 'K5', 'K6', 'K6', 'K6', 'K6']),
    horror: seq(['X0', 'X1', 'X2', 'X3', 'X4', 'X5', 'X6', 'X7', 'X8', 'X9', 'X10', 'rest']),
    intro: { loop: false, keys: [[0, 'I0'], [2, 'I1'], [3, 'I0'], [5, 'I2'], [8, 'I3'], [10, 'I4'], [12, 'I5'], [14, 'I6'], [16, 'I7'], [18, 'I8'], [21, 'rest']] },
  };
  return { poses, clips };
}
