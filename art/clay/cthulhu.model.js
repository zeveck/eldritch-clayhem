// "Cthulhu, the Dreamer in R'lyeh, as a hunched clay fighter 2.6 m tall: a top-heavy octopus head with a
//  writhing face-tentacle beard, angry yellow bead eyes, scaly sea-green body, clawed arms reaching forward,
//  thick crouched legs on clawed feet, and dark-green bat wings folded high above the shoulders."
// Strikers: L = face tentacles (beard), M = right claw arm (armR, near side), H = left claw arm (armL, overhead,
// swings in front), E = right wing (wingR, buffet, longest reach). Rig: see lib/biped.js.
import { clawLeg, curlPath, limb, scales, slab, idleClip, mergePose, kneeBend, plantBody } from './lib/biped.js';

export const meta = { name: 'cthulhu', reference: '../../design/mockups/cthulhu.png', light: 'studio', backdrop: 0xeedcc0 };

export function build(tk) {
  const { sd, op, piece, bead, root, onSurface } = tk;
  const GREEN = 0x78967a, GREEN_D = 0x5e7d62, WING = 0x3d5a4a, PURPLE = 0x7a4f8c, BONE = 0xe2c985, EYE = 0xf6d63a;
  const MAT = { detail: 1.6, prints: 0.8, shine: 0.18, scale: 6, wax: 0.5, tint: 0.7 };
  const CLAWMAT = { detail: 1.1, prints: 0.4, shine: 0.35, scale: 7, wax: 0.4, tint: 0.5 };

  // ---- body (pelvis), pivot at the feet ----
  const body = root.part('body', { turn: [0, -0.6, 0] });   // staged three-quarter: ≈34° toward the sprite camera
  body.add(piece(sd.ellipsoid(0, 0.43, -0.01, 0.15, 0.09, 0.12), GREEN, { seed: 1, detail: 40, material: MAT }));
  body.attach('Core', [0, 0.56, 0.02]);

  // ---- legs: wide, crouched, clawed ----
  for (const s of [-1, 1]) {
    clawLeg(tk, body, {
      side: s, hip: [s * 0.1, 0.42, 0], knee: [s * 0.21, 0.25, 0.09], ankle: [s * 0.24, 0.08, -0.02],
      rThigh: 0.085, rKnee: 0.066, rAnkle: 0.047, footR: [0.07, 0.045, 0.09], toes: 3, toeLen: 0.06,
      skin: GREEN, claw: BONE, mat: MAT, clawMat: CLAWMAT, seed: s < 0 ? 10 : 20, detail: 44, scaleBumps: 10, footDetail: 46, clawDetail: 100,
    });
  }

  // ---- chest: hunched, scaly, broad shoulders; pivot at the waist ----
  const chest = body.part('chest', { at: [0, 0.47, 0] });
  let torso = op.blend(0.05,
    sd.ellipsoid(0, 0.54, 0.03, 0.17, 0.12, 0.14),
    sd.ellipsoid(0, 0.63, 0.01, 0.21, 0.11, 0.15),
    sd.ellipsoid(0, 0.69, -0.02, 0.24, 0.08, 0.13),
    sd.ellipsoid(0, 0.70, -0.09, 0.16, 0.09, 0.09),
    sd.sphere(-0.21, 0.67, 0.01, 0.075), sd.sphere(0.21, 0.67, 0.01, 0.075));
  torso = scales(tk, torso, [[0, 0.55, 0], [0, 0.65, 0], [-0.15, 0.66, 0], [0.15, 0.66, 0]], { n: 50, r: 0.05, flat: 0.55, seed: 5 });
  chest.add(piece(torso, GREEN, { seed: 2, detail: 36, material: MAT }));

  // ---- head: big octopus mantle, brows, yellow eyes; pivot at the neck ----
  const head = chest.part('head', { at: [0, 0.74, 0.07] });
  const face = sd.ellipsoid(0, 0.84, 0.10, 0.122, 0.115, 0.115);
  const mantle = op.blend(0.05, sd.ellipsoid(0, 0.93, 0.01, 0.145, 0.14, 0.15), sd.ellipsoid(0, 0.95, -0.08, 0.12, 0.11, 0.11));
  let skull = op.blend(0.05, face, mantle);
  skull = scales(tk, skull, [[0, 0.94, 0], [0, 0.9, -0.04]], { n: 16, r: 0.045, seed: 9, keep: (d) => d[1] > 0.1 });
  head.add(piece(skull, GREEN, { seed: 3, detail: 38, lumps: 0.6, dents: 1, material: MAT }));
  const fc = [0, 0.86, 0.08];
  // brow ridges, angled down to the middle: a scowl
  const brows = [];
  for (const s of [-1, 1]) {
    const a = onSurface(face, fc, [s * 0.18, 0.28, 1], 0.004), b = onSurface(face, fc, [s * 0.7, 0.62, 1], 0.004);
    brows.push(sd.capsule(a, b, 0.02, 0.024));
  }
  head.add(piece(op.union(...brows), GREEN_D, { seed: 4, detail: 100, lumps: 0.4, dents: 0.5, material: MAT }));
  for (const s of [-1, 1]) head.add(bead(onSurface(face, fc, [s * 0.42, 0.06, 1], 0.012), 0.022, EYE));
  head.attach('Head', [0, 1.07, 0.0]);

  // ---- face tentacles (L striker): one bending part, pivot under the eyes ----
  const beard = head.part('beard', { at: [0, 0.8, 0.19] }).bend({ bones: 3 });
  const tents = [
    { x: -0.085, len: 0.24, curl: [-1, 0.3, 0.3] }, { x: -0.052, len: 0.33, curl: [-0.7, 0.2, 0.6] },
    { x: -0.018, len: 0.42, curl: [-0.2, 0.3, 0.6] }, { x: 0.018, len: 0.38, curl: [0.3, 0.3, 0.6] },
    { x: 0.052, len: 0.3, curl: [0.7, 0.2, 0.6] }, { x: 0.085, len: 0.23, curl: [1, 0.3, 0.3] },
  ];
  const green = [], purple = [];
  let tipL = null, best = 0;
  for (const t of tents) {
    const base = onSurface(face, fc, [t.x * 6, -0.55, 1], 0.012);
    const path = curlPath(base, [t.x * 1.6, -1, 0.04], t.curl, { len: t.len, k0: 0.2, k1: 15, n: 14 });
    green.push(sd.coil(path, 0.034, 0.013));
    purple.push(sd.coil(path.map((p) => [p[0], p[1] + 0.004, p[2] - 0.014]), 0.027, 0.011));
    if (t.len > best) { best = t.len; tipL = path[path.length - 1]; }
  }
  beard.add(piece(op.union(...green), GREEN, { seed: 6, detail: 74, lumps: 0.5, dents: 0.5, material: MAT }));
  beard.add(piece(op.union(...purple), PURPLE, { seed: 7, detail: 56, lumps: 0.4, dents: 0.3, material: MAT }));
  beard.attach('Strike_L', tipL);

  // ---- clawed arms (M = right, H = left): bending, pivots at the shoulders ----
  for (const s of [-1, 1]) {
    const tag = s < 0 ? 'R' : 'L';
    const S = [s * 0.22, 0.67, 0.02], E = [s * 0.33, 0.53, 0.09], W = [s * 0.32, 0.44, 0.22], H = [s * 0.315, 0.42, 0.265];
    const arm = chest.part(`arm${tag}`, { at: S }).bend({ bones: 3 });
    let shape = op.blend(0.03, limb(tk, [S, E, W], [0.085, 0.07, 0.058], 0.035), sd.ellipsoid(H[0], H[1], H[2], 0.062, 0.048, 0.06));
    shape = scales(tk, shape, [[s * 0.28, 0.6, 0.05], E, [s * 0.325, 0.48, 0.16]], { n: 12, r: 0.04, seed: s < 0 ? 31 : 41 });
    const claws = [];
    let tip = null;
    for (let i = -1; i <= 1; i++) {
      const fb = [H[0] + i * 0.035 * -s, H[1] - 0.005, H[2] + 0.025];
      const ft = [fb[0] + i * 0.022 * -s, fb[1] - 0.018, fb[2] + 0.045];
      shape = op.blend(0.015, shape, sd.capsule(fb, ft, 0.024, 0.019));
      const c0 = [ft[0], ft[1], ft[2] + 0.01];
      const c2 = [c0[0] + i * 0.008 * -s, c0[1] - 0.055, c0[2] + 0.04];
      claws.push(sd.coil([c0, [c0[0], c0[1] - 0.012, c0[2] + 0.035], c2], 0.019, 0.004));
      if (i === 0) tip = c2;
    }
    // a thumb claw on the inner side
    const tb = [H[0] - s * 0.045, H[1] - 0.01, H[2] + 0.0];
    shape = op.blend(0.015, shape, sd.capsule([H[0] - s * 0.02, H[1], H[2] - 0.01], tb, 0.024, 0.019));
    claws.push(sd.coil([tb, [tb[0] - s * 0.025, tb[1] - 0.01, tb[2] + 0.02], [tb[0] - s * 0.03, tb[1] - 0.04, tb[2] + 0.04]], 0.017, 0.004));
    arm.add(piece(shape, GREEN, { seed: s < 0 ? 30 : 40, detail: 42, lumps: 0.9, material: MAT }));
    arm.add(piece(op.union(...claws), BONE, { seed: s < 0 ? 32 : 42, detail: 120, lumps: 0.3, dents: 0.4, material: CLAWMAT }));
    arm.attach(`Strike_${s < 0 ? 'M' : 'H'}`, tip);
  }

  // ---- wings (E = right wing): folded high above the shoulders, swept back; pivots at the roots ----
  const WS = 1.15, W2 = Object.fromEntries(Object.entries({ O: [0, 0], Wr: [0.11, 0.34], F1: [0.37, 0.2], F2: [0.3, 0.06], F3: [0.15, 0.0] }).map(([k, v]) => [k, v.map((x) => x * WS)]));
  const sweep = 0.75, ROOT = [0.11, 0.72, -0.1];
  const place = (p, s) => {                       // local (u, v, w) -> model space, as op.rotateY then move
    const c = Math.cos(sweep), sn = Math.sin(sweep);
    const x = c * p[0] + sn * (p[2] || 0), z = -sn * p[0] + c * (p[2] || 0);
    return [s * (x + ROOT[0]), p[1] + ROOT[1], z + ROOT[2]];
  };
  const toModel = (f, s) => { const g = op.move(op.rotateY(f, sweep), ROOT[0], ROOT[1], ROOT[2]); return s < 0 ? op.mirrorX(g) : g; };
  const { O, Wr, F1, F2, F3 } = W2;
  let membrane = slab([O, Wr, F1, F2, F3], 0.02, 0.01);
  for (const [a, b] of [[F1, F2], [F2, F3], [F3, O]]) {       // scallops between the finger tips
    const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], d = [-(b[1] - a[1]), b[0] - a[0]], l = Math.hypot(...d);
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    membrane = op.carve(0.01, membrane, sd.sphere(m[0] + (d[0] / l) * L * 0.42, m[1] + (d[1] / l) * L * 0.42, 0, L * 0.6));
  }
  const p3 = (q, w = 0) => [q[0], q[1], w];
  const bones = op.union(
    sd.coil([p3(O), p3([0.05, 0.16], 0.014), p3(Wr, 0.012)], 0.03, 0.02),
    ...[F1, F2, F3].map((F) => sd.coil([p3(Wr, 0.012), p3([(Wr[0] + F[0]) / 2, (Wr[1] + F[1]) / 2 + 0.01], 0.016), p3(F, 0.012)], 0.018, 0.01)));
  const hook = sd.coil([p3([Wr[0], Wr[1] + 0.01]), p3([Wr[0] - 0.005, Wr[1] + 0.035]), p3([Wr[0] - 0.03, Wr[1] + 0.045])], 0.014, 0.004);
  for (const s of [-1, 1]) {
    const tag = s < 0 ? 'R' : 'L';
    const wing = chest.part(`wing${tag}`, { at: [s * ROOT[0], ROOT[1], ROOT[2]] }).bend({ bones: 3 });
    wing.add(piece(toModel(membrane, s), WING, { seed: s < 0 ? 50 : 60, detail: 46, lumps: 0.5, dents: 1, material: MAT }));
    wing.add(piece(toModel(bones, s), GREEN_D, { seed: s < 0 ? 51 : 61, detail: 70, lumps: 0.6, material: MAT }));
    wing.add(piece(toModel(hook, s), BONE, { seed: s < 0 ? 52 : 62, detail: 150, lumps: 0.3, material: CLAWMAT }));
    if (s < 0) wing.attach('Strike_E', place(p3(F1), s));
  }

  // ---- poses ----
  // Staging: body is turned -0.6 about y, so the chest's forward (+Z) points at the camera and the screen's right.
  // A strike twists the chest toward profile (+y) and turns the striker toward +X to run along the screen; a body
  // `move` is in world space (+z = screen right). The far (left) arm and wing cross in front with -z / -y turns.
  // Leg geometry for plantBody (keeps the feet on the floor as the knees bend).
  const GEO = { R: { hip: [-0.1, 0.42, 0], ankle: [-0.24, 0.08, -0.02], rAnkle: 0.047 }, L: { hip: [0.1, 0.42, 0], ankle: [0.24, 0.08, -0.02], rAnkle: 0.047 } };
  const P = mergePose;
  const plant = (pose, o) => plantBody(GEO, pose, o);
  const knees = (k, f = null) => P(kneeBend('R', k, f), kneeBend('L', k, f));
  const arms = (r, l) => ({ armR: r, armL: l });
  // wings: named spreads, from a small solver (wing tip direction, membrane facing the camera)
  const W = {
    upR: { turn: [0.3, -0.3, -0.2] }, upL: { turn: [1.0, 0.9, -0.5] },          // raised up and back (hover, roar)
    highR: { turn: [0.8, -0.1, -0.3] }, highL: { turn: [1.6, 0.6, -0.5] },      // spread high, far wing forward
    wrapR: { turn: [0.5, 2.0, 0.0] }, wrapL: { turn: [-0.3, -1.2, -0.9] },      // wrapped round the front (intro)
    fwdR: { turn: [-0.1, 2.3, -0.1] }, fwdL: { turn: [0.0, -1.6, -0.1] },       // swept forward (madness)
    tuckR: { turn: [0, -0.25, 0.1] }, tuckL: { turn: [0, 0.25, -0.1] },         // folded tight
  };
  // wings(r, l, cx): named wing turns; cx = the pose's chest hunch, taken off so the wings keep their place on screen
  const wings = (r, l, cx = 0) => {
    const w = (v) => (v && v.turn ? { turn: [v.turn[0] - cx, v.turn[1], v.turn[2]], hunch: true } : v);
    return { wingR: w(W[r + 'R'] ?? r), wingL: w(W[l + 'L'] ?? l) };
  };

  const breathe = {
    chest: { squash: 1.03, turn: [-0.04, 0, 0] },
    head: { turn: [0.05, 0, 0.02] },
    beard: { bend: [-0.07, 0, 0.02] },
    armR: { bend: [[-0.05, 0, 0], [-0.05, 0, 0], [0, 0, 0]] },
    armL: { bend: [[-0.05, 0, 0], [-0.05, 0, 0], [0, 0, 0]] },
    wingR: { turn: [0, 0, 0.06] },
    wingL: { turn: [0, 0, -0.06] },
  };

  const poses = {
    breathe,

    // -- walk: heavy stomp (contact R fwd / pass / contact L fwd / pass) --
    walkA: plant(P({ legR: { turn: [-0.3, 0, 0] }, footR: { turn: [0.15, 0, 0] }, legL: { turn: [0.3, 0, 0] }, footL: { turn: [-0.3, 0, 0] },
      chest: { turn: [0.06, -0.08, 0.04] }, head: { turn: [-0.04, 0.06, -0.03] }, armR: { turn: [0.2, 0, 0] }, armL: { turn: [-0.25, 0, 0] },
      beard: { bend: [0.1, 0, 0.12] }, wingR: { turn: [0, 0, 0.05] }, wingL: { turn: [0, 0, -0.05] } }), { lift: -0.01 }),
    walkPassA: plant(P(kneeBend('L', 0.5), { legL: { turn: [-0.1, 0, 0], bend: [[-0.5, 0, 0], [1.0, 0, 0]] }, footL: { turn: [-0.4, 0, 0] },
      chest: { turn: [0.02, 0, 0] }, beard: { bend: [-0.05, 0, 0] }, wingR: { turn: [0, 0, -0.05] }, wingL: { turn: [0, 0, 0.05] } }), { which: 'R', lift: 0.015 }),
    walkB: plant(P({ legL: { turn: [-0.3, 0, 0] }, footL: { turn: [0.3, 0, 0] }, legR: { turn: [0.3, 0, 0] }, footR: { turn: [-0.3, 0, 0] },
      chest: { turn: [0.06, 0.08, -0.04] }, head: { turn: [-0.04, -0.06, 0.03] }, armL: { turn: [0.2, 0, 0] }, armR: { turn: [-0.25, 0, 0] },
      beard: { bend: [0.1, 0, -0.12] }, wingR: { turn: [0, 0, 0.05] }, wingL: { turn: [0, 0, -0.05] } }), { lift: -0.01 }),
    walkPassB: plant(P({ legR: { turn: [-0.1, 0, 0], bend: [[-0.5, 0, 0], [1.0, 0, 0]] }, footR: { turn: [-0.4, 0, 0] },
      chest: { turn: [0.02, 0, 0] }, beard: { bend: [-0.05, 0, 0] }, wingR: { turn: [0, 0, -0.05] }, wingL: { turn: [0, 0, 0.05] } }), { which: 'L', lift: 0.015 }),

    // -- crouch --
    crouchDip: plant(P(knees(0.25), { chest: { turn: [0.08, 0, 0] } })),
    crouchLow: plant(P(knees(1.45), { chest: { turn: [0.34, 0, 0], squash: 0.94 }, head: { turn: [-0.28, 0, 0] }, beard: { bend: [0.15, 0, 0] },
      armR: { turn: [-0.2, 0, 0], bend: [[0, 0, 0], [-0.5, 0, 0], [0, 0, 0]] }, armL: { turn: [-0.2, 0, 0], bend: [[0, 0, 0], [-0.5, 0, 0], [0, 0, 0]] }, ...wings('tuck', 'tuck') })),
    crouch: plant(P(knees(1.3), { chest: { turn: [0.3, 0, 0] }, head: { turn: [-0.24, 0, 0] }, beard: { bend: [0.1, 0, 0] },
      armR: { turn: [-0.15, 0, 0], bend: [[0, 0, 0], [-0.45, 0, 0], [0, 0, 0]] }, armL: { turn: [-0.15, 0, 0], bend: [[0, 0, 0], [-0.45, 0, 0], [0, 0, 0]] }, ...wings('tuck', 'tuck') })),

    // -- jump (in place; the game moves it) --
    jumpSquat: plant(P(knees(1.1), { chest: { turn: [0.25, 0, 0], squash: 0.92 }, head: { turn: [-0.2, 0, 0] }, armR: { turn: [-0.35, 0, 0] }, armL: { turn: [-0.35, 0, 0] }, ...wings('up', 'up') })),
    jumpStretch: plant(P(knees(-0.15), { legR: { turn: [0.15, 0, 0], bend: [[0.15, 0, 0], [-0.3, 0, 0]] }, legL: { turn: [0.15, 0, 0], bend: [[0.15, 0, 0], [-0.3, 0, 0]] },
      footR: { turn: [0.15, 0, 0] }, footL: { turn: [0.15, 0, 0] }, chest: { turn: [-0.12, 0, 0], squash: 1.08 }, head: { turn: [-0.1, 0, 0] }, beard: { bend: [0.3, 0, 0] },
      armR: { turn: [-0.6, 0, 0] }, armL: { turn: [-0.6, 0, 0] }, ...wings('high', 'high') }), { lift: 0.045 }),
    jumpRise: { body: { move: [0, 0.08, 0] }, ...knees(0.5), chest: { turn: [0.05, 0, 0] }, beard: { bend: [0.35, 0, 0] }, armR: { turn: [-0.3, 0, 0] }, armL: { turn: [-0.3, 0, 0] }, ...wings('high', 'high') },
    jumpPeak: { body: { move: [0, 0.1, 0] }, ...knees(0.9), chest: { turn: [0.15, 0, 0] }, head: { turn: [-0.15, 0, 0] }, beard: { bend: [-0.1, 0, 0] },
      armR: { turn: [-0.5, 0, 0], bend: [[0, 0, 0], [-0.4, 0, 0], [0, 0, 0]] }, armL: { turn: [-0.5, 0, 0], bend: [[0, 0, 0], [-0.4, 0, 0], [0, 0, 0]] },
      wingR: { turn: [-0.5, 0.3, 0.6] }, wingL: { turn: [-0.2, -0.4, -0.7] } },
    jumpFall: { body: { move: [0, 0.07, 0] }, ...knees(0.35), chest: { turn: [0.0, 0, 0] }, head: { turn: [-0.1, 0, 0] }, beard: { bend: [0.4, 0, 0] },
      armR: { turn: [-0.8, 0, 0] }, armL: { turn: [-0.8, 0, 0] }, ...wings('up', 'up') },
    jumpReach: plant(P(knees(0.05), { legR: { turn: [-0.15, 0, 0] }, legL: { turn: [-0.15, 0, 0] }, footR: { turn: [0.25, 0, 0] }, footL: { turn: [0.25, 0, 0] },
      chest: { turn: [-0.05, 0, 0] }, beard: { bend: [0.3, 0, 0] }, armR: { turn: [-0.6, 0, 0] }, armL: { turn: [-0.6, 0, 0] }, ...wings('high', 'high') }), { lift: 0.03 }),
    land: plant(P(knees(1.3), { chest: { turn: [0.38, 0, 0], squash: 0.88 }, head: { turn: [-0.3, 0, 0] }, beard: { bend: [-0.25, 0, 0] },
      armR: { turn: [-0.45, 0, -0.15] }, armL: { turn: [-0.45, 0, 0.15] }, ...wings('up', 'up') })),
    landSettle: plant(P(knees(0.3), { chest: { turn: [0.1, 0, 0], squash: 0.97 }, head: { turn: [-0.08, 0, 0] }, beard: { bend: [0.05, 0, 0] } })),

    // -- dash: a low winged lunge --
    dashBack: plant(P(knees(0.35), { chest: { turn: [-0.15, 0, 0] }, head: { turn: [0.08, 0, 0] }, armR: { turn: [0.3, 0, 0] }, armL: { turn: [0.3, 0, 0] }, ...wings('up', 'up') })),
    dashGo: plant(P(knees(0.9), { chest: { turn: [0.4, 0.05, 0] }, head: { turn: [-0.35, 0, 0] }, beard: { bend: [0.55, 0, 0] },
      armR: { turn: [-0.15, 0, 0] }, armL: { turn: [-0.2, 0, 0] }, ...wings({ turn: [-0.2, -0.3, -0.2] }, { turn: [0.5, 0.9, -0.5] }) }), { extra: [0, 0, 0.04] }),
    dashGlide: plant(P(knees(0.8), { chest: { turn: [0.36, 0.05, 0] }, head: { turn: [-0.3, 0, 0] }, beard: { bend: [0.45, 0, 0.1] },
      armR: { turn: [-0.15, 0, 0] }, armL: { turn: [-0.2, 0, 0] }, ...wings({ turn: [-0.1, -0.2, -0.1] }, { turn: [0.6, 0.7, -0.4] }) }), { extra: [0, 0, 0.03] }),
    dashBrake: plant(P(knees(0.6), { legL: { turn: [-0.3, 0, 0], bend: [[-0.3, 0, 0], [0.6, 0, 0]] }, footL: { turn: [0.0, 0, 0] },
      chest: { turn: [-0.05, 0, 0], squash: 0.95 }, head: { turn: [0.05, 0, 0] }, beard: { bend: [-0.3, 0, 0] },
      armR: { turn: [-0.4, 0, 0] }, armL: { turn: [-0.4, 0, 0] }, ...wings('tuck', 'tuck') }), { which: 'R' }),

    // -- block: claws crossed in front of the face, far claw in front --
    blockFlinch: plant(P(knees(0.35), { chest: { turn: [-0.08, -0.1, 0] }, head: { turn: [0.15, 0, 0] }, beard: { bend: [0.2, 0, 0] },
      armR: { turn: [-1.2, 0.3, 0], bend: [[0, 0, 0], [-0.9, 0, 0], [0, 0, 0]] }, armL: { turn: [-1.2, -0.2, -0.4], bend: [[0, 0, 0], [-0.9, 0, 0], [0, 0, 0]] }, ...wings('tuck', 'tuck') })),
    block: plant(P(knees(0.45), { chest: { turn: [0.12, 0.05, 0] }, head: { turn: [0.15, 0, 0] }, beard: { bend: [0.25, 0, 0] },
      armR: { turn: [-1.45, 0.4, 0], bend: [[0, 0, 0], [-1.2, 0, 0], [0, 0, 0]] }, armL: { turn: [-1.5, -0.2, -0.55], bend: [[0, 0, 0], [-1.1, 0, 0], [0, 0, 0]] },
      wingR: { turn: [0.1, 0.5, 0] }, wingL: { turn: [0, -0.4, 0] } })),
    blockHold: plant(P(knees(0.5), { chest: { turn: [0.16, 0.05, 0], squash: 0.98 }, head: { turn: [0.18, 0, 0] }, beard: { bend: [0.3, 0, 0] },
      armR: { turn: [-1.45, 0.4, 0], bend: [[0, 0, 0], [-1.25, 0, 0], [0, 0, 0]] }, armL: { turn: [-1.5, -0.2, -0.55], bend: [[0, 0, 0], [-1.15, 0, 0], [0, 0, 0]] },
      wingR: { turn: [0.1, 0.55, 0] }, wingL: { turn: [0, -0.45, 0] } })),

    // -- hit --
    hit0: plant(P(knees(0.2), { chest: { turn: [-0.35, -0.15, 0.08] }, head: { turn: [-0.4, -0.1, 0.1] }, beard: { bend: [-0.6, 0, 0.2] },
      armR: { turn: [0.5, 0, 0.3] }, armL: { turn: [0.4, 0, -0.4] }, wingR: { turn: [0.2, -0.2, -0.3] }, wingL: { turn: [0.3, 0.3, 0.3] } }), { extra: [0, 0, -0.02] }),
    hit1: plant(P(knees(0.3), { chest: { turn: [-0.45, -0.2, 0.1] }, head: { turn: [-0.35, -0.15, 0.12] }, beard: { bend: [-0.3, 0, 0.3] },
      armR: { turn: [0.6, 0, 0.35] }, armL: { turn: [0.5, 0, -0.45] }, wingR: { turn: [0.3, -0.3, -0.4] }, wingL: { turn: [0.4, 0.4, 0.4] } }), { extra: [0, 0, -0.035] }),
    hit2: plant(P(knees(0.3), { chest: { turn: [-0.15, -0.08, 0.04] }, head: { turn: [-0.1, -0.05, 0.05] }, beard: { bend: [0.2, 0, 0.1] },
      armR: { turn: [0.25, 0, 0.1] }, armL: { turn: [0.2, 0, -0.15] } }), { extra: [0, 0, -0.015] }),
    hit3: plant(P(knees(0.12), { chest: { turn: [-0.04, 0, 0] }, beard: { bend: [0.08, 0, 0] } })),

    // -- victory: wings high, claws raised, roaring (two alternating writhes) --
    vicA: plant(P(knees(-0.05), { chest: { turn: [-0.2, 0.15, 0], squash: 1.05 }, head: { turn: [-0.25, -0.2, 0.05] }, beard: { bend: [[-0.3, 0, 0.35], [-0.3, 0, -0.3], [-0.2, 0, 0.3]] },
      armR: { turn: [-1.7, 0, -0.9], bend: [[0, 0, 0], [-0.5, 0, 0], [0, 0, 0]] }, armL: { turn: [-1.7, 0, 0.9], bend: [[0, 0, 0], [-0.5, 0, 0], [0, 0, 0]] }, ...wings('up', 'up') }), { lift: 0.01 }),
    vicB: plant(P(knees(0.1), { chest: { turn: [-0.12, 0.1, 0], squash: 1.0 }, head: { turn: [-0.15, -0.25, -0.05] }, beard: { bend: [[-0.2, 0, -0.35], [-0.2, 0, 0.3], [-0.1, 0, -0.3]] },
      armR: { turn: [-1.5, 0, -0.75], bend: [[0, 0, 0], [-0.8, 0, 0], [0, 0, 0]] }, armL: { turn: [-1.5, 0, 0.75], bend: [[0, 0, 0], [-0.8, 0, 0], [0, 0, 0]] },
      wingR: { turn: [0.5, -0.25, -0.15] }, wingL: { turn: [1.2, 0.85, -0.4] } })),

    // ===== normals =====
    // 5L: tentacle lash
    l0: { chest: { turn: [-0.1, -0.05, 0] }, head: { turn: [-0.25, -0.1, 0] }, beard: { bend: [0.45, 0, 0] } },
    l1: { chest: { turn: [0.0, 0.1, 0] }, head: { turn: [-0.1, 0.1, 0] }, beard: { bend: [0.2, 0.1, 0] } },
    lHit: plant(P(knees(0.2), { chest: { turn: [0.22, 0.3, 0] }, head: { turn: [0.25, 0.45, 0] }, beard: { bend: [[-0.5, 0.2, 0], [-0.4, 0.15, 0], [-0.3, 0.1, 0]] } }), { extra: [0, 0, 0.03] }),
    l3: plant(P(knees(0.15), { chest: { turn: [0.18, 0.25, 0] }, head: { turn: [0.2, 0.35, 0] }, beard: { bend: [[-0.2, 0.1, 0], [-0.1, 0.1, 0], [0.2, 0, 0]] } }), { extra: [0, 0, 0.02] }),
    l4: { chest: { turn: [0.05, 0.08, 0] }, head: { turn: [0.05, 0.1, 0] }, beard: { bend: [0.15, 0, 0] } },

    // 5M: right claw swipe
    m0: { chest: { turn: [-0.05, -0.25, 0] }, armR: { turn: [0.5, 0, 0.2], bend: [[0, 0, 0], [-0.7, 0, 0], [0, 0, 0]] }, head: { turn: [0, 0.1, 0] } },
    m1: plant(P(knees(0.2), { chest: { turn: [-0.08, -0.35, 0] }, armR: { turn: [0.7, -0.1, 0.35], bend: [[0, 0, 0], [-0.9, 0, 0], [-0.3, 0, 0]] }, head: { turn: [0, 0.15, 0] }, beard: { bend: [0.1, 0, 0.1] } })),
    m2: plant(P(knees(0.2), { chest: { turn: [0.1, 0.1, 0] }, armR: { turn: [-0.6, 0.2, 0.3], bend: [[0, 0, 0], [-0.6, 0, 0], [0, 0, 0]] }, beard: { bend: [0.1, 0, 0] } }), { extra: [0, 0, 0.015] }),
    mHit: plant(P(knees(0.3), { body: { turn: [0.12, 0, 0] }, chest: { turn: [0.15, 0.45, 0] }, head: { turn: [-0.05, 0.05, 0] }, armR: { turn: [-1.4, 0.5, 0.15], bend: [[0, 0.1, 0], [0.0, 0, 0], [0.25, 0, 0]] },
      armL: { turn: [0.35, 0, 0.1] }, beard: { bend: [0.15, -0.2, 0] } }), { extra: [0, 0, 0.05] }),
    m4: plant(P(knees(0.3), { body: { turn: [0.12, 0, 0] }, chest: { turn: [0.2, 0.52, 0] }, head: { turn: [0.05, 0.1, 0] }, armR: { turn: [-1.1, 0.75, 0.1], bend: [[0, 0.1, 0], [-0.3, 0, 0], [0.2, 0, 0]] },
      armL: { turn: [0.3, 0, 0] }, beard: { bend: [0.2, -0.3, 0] } }), { extra: [0, 0, 0.03] }),
    m5: plant(P(knees(0.15), { chest: { turn: [0.12, 0.25, 0] }, armR: { turn: [-0.5, 0.4, 0], bend: [[0, 0, 0], [-0.3, 0, 0], [0, 0, 0]] }, beard: { bend: [0.05, -0.1, 0] } }), { extra: [0, 0, 0.015] }),

    // 5H: left claw overhead, chops down in front of the face
    h0: plant(P(knees(0.15), { chest: { turn: [-0.12, -0.1, 0] }, head: { turn: [-0.1, 0, 0] }, armL: { turn: [-1.6, 0, -0.35], bend: [[0, 0, 0], [-0.6, 0, 0], [0, 0, 0]] }, beard: { bend: [0.2, 0, 0] } })),
    h1: plant(P(knees(-0.05), { chest: { turn: [-0.25, -0.15, 0], squash: 1.04 }, head: { turn: [-0.2, 0, 0] }, armL: { turn: [-2.2, -0.1, -0.55], bend: [[0, 0, 0], [-0.5, 0, 0], [-0.3, 0, 0]] },
      armR: { turn: [0.25, 0, 0] }, beard: { bend: [0.3, 0, 0] }, ...wings('up', 'up') }), { lift: 0.01 }),
    h2: plant(P(knees(-0.05), { chest: { turn: [-0.28, -0.15, 0], squash: 1.05 }, head: { turn: [-0.22, 0, 0] }, armL: { turn: [-2.35, -0.1, -0.6], bend: [[0, 0, 0], [-0.6, 0, 0], [-0.4, 0, 0]] },
      armR: { turn: [0.3, 0, 0] }, beard: { bend: [0.35, 0, 0] }, ...wings('up', 'up') }), { lift: 0.015 }),
    h3: plant(P(knees(0.2), { chest: { turn: [0.05, 0.1, 0] }, head: { turn: [0.0, 0.05, 0] }, armL: { turn: [-2.2, 0.1, -0.45], bend: [[0, 0, 0], [-0.3, 0, 0], [0, 0, 0]] },
      armR: { turn: [0.3, 0, 0] }, beard: { bend: [0.1, 0, 0] } }), { extra: [0, 0, 0.02] }),
    hHit: plant(P(knees(0.4), { body: { turn: [0.1, 0, 0] }, chest: { turn: [0.35, 0.25, 0] }, head: { turn: [0.1, 0.1, 0] }, armL: { turn: [-1.2, 0.25, -0.5], bend: [[0, 0, 0], [-0.1, 0, 0], [0.25, 0, 0]] },
      armR: { turn: [0.4, 0, 0.1] }, beard: { bend: [-0.2, 0, 0] } }), { extra: [0, 0, 0.05] }),
    h5: plant(P(knees(0.45), { body: { turn: [0.1, 0, 0] }, chest: { turn: [0.4, 0.28, 0] }, head: { turn: [0.12, 0.1, 0] }, armL: { turn: [-1.0, 0.25, -0.5], bend: [[0, 0, 0], [-0.1, 0, 0], [0.3, 0, 0]] },
      armR: { turn: [0.4, 0, 0.1] }, beard: { bend: [-0.1, 0, 0] } }), { extra: [0, 0, 0.05] }),
    h6: plant(P(knees(0.45), { chest: { turn: [0.42, 0.2, 0] }, head: { turn: [0.1, 0.05, 0] }, armL: { turn: [-0.5, 0.15, -0.4], bend: [[0, 0, 0], [-0.2, 0, 0], [0.3, 0, 0]] },
      armR: { turn: [0.3, 0, 0.1] }, beard: { bend: [0.1, 0, 0] } }), { extra: [0, 0, 0.04] }),
    h7: plant(P(knees(0.25), { chest: { turn: [0.2, 0.1, 0] }, armL: { turn: [-0.3, 0.05, -0.2] }, beard: { bend: [0.1, 0, 0] } }), { extra: [0, 0, 0.02] }),

    // 5E: wing buffet with a lunge step (rear foot R planted, front foot L steps out)
    // The wing is short beside the huge head, so the buffet swings it over the shoulder in the screen's plane (membrane
    // to the camera) and slides its root up and forward ("move", a stop-motion cheat) to clear the face; the body
    // tilts into the lunge about the rear foot (body turn x: world space, along the screen).
    e0: plant(P(knees(0.3), { chest: { turn: [-0.1, -0.2, 0] }, head: { turn: [-0.08, 0.05, 0] }, wingR: { turn: [0.35, -0.5, -0.3] }, wingL: { turn: [0.3, 0.3, 0] },
      armR: { turn: [0.3, 0, 0.2] }, beard: { bend: [0.15, 0, 0] } }), { extra: [0, 0, -0.02] }),
    e1: plant(P(knees(0.45), { chest: { turn: [-0.15, -0.3, 0], squash: 0.97 }, head: { turn: [-0.1, 0.08, 0] }, wingR: { turn: [0.6, -0.7, -0.45] }, wingL: { turn: [0.5, 0.4, 0] },
      armR: { turn: [0.45, 0, 0.3] }, armL: { turn: [-0.3, 0, 0] }, beard: { bend: [0.25, 0, 0.1] } }), { extra: [0, 0, -0.03] }),
    e2: { body: { turn: [0.08, 0, 0], move: [0, 0.0, 0.0] }, legR: { turn: [0.15, 0, 0], bend: [[-0.15, 0, 0], [0.3, 0, 0]] }, footR: { turn: [-0.25, 0, 0] },
      legL: { turn: [-0.6, 0, 0], bend: [[-0.5, 0, 0], [1.0, 0, 0]] }, footL: { turn: [0.2, 0, 0] },
      chest: { turn: [0.0, 0.1, 0] }, head: { turn: [-0.1, 0.0, 0] }, wingR: { turn: [1.0, -0.8, -0.25], move: [0, 0.05, 0.07] }, armR: { turn: [0.5, 0, 0.2] }, armL: { turn: [-0.4, 0, 0] }, beard: { bend: [0.3, 0, 0] } },
    e3: { body: { turn: [0.18, 0, 0], move: [0, -0.005, 0.015] }, legR: { turn: [0.3, 0, 0], bend: [[-0.05, 0, 0], [0.1, 0, 0]] }, footR: { turn: [-0.6, 0, 0] }, legL: { turn: [-0.85, 0, 0], bend: [[-0.35, 0, 0], [0.75, 0, 0]] }, footL: { turn: [0.15, 0, 0] },
      chest: { turn: [0.1, 0.3, 0] }, head: { turn: [-0.15, -0.1, 0] }, wingR: { turn: [1.5, -0.95, -0.2], move: [0, 0.1, 0.14] }, armR: { turn: [0.55, 0, 0.25] }, armL: { turn: [-0.4, 0, -0.1] }, beard: { bend: [0.4, 0, 0] } },
    eHit: { body: { turn: [0.3, 0, 0], move: [0, -0.01, 0.03] }, legR: { turn: [0.3, 0, 0], bend: [[-0.05, 0, 0], [0.1, 0, 0]] }, footR: { turn: [-0.6, 0, 0] }, legL: { turn: [-0.85, 0, 0], bend: [[-0.35, 0, 0], [0.75, 0, 0]] }, footL: { turn: [0.15, 0, 0] },
      chest: { turn: [0.2, 0.4, 0] }, head: { turn: [-0.15, -0.15, 0] }, wingR: { turn: [2.0, -1.0, -0.1], move: [0, 0.12, 0.18] }, wingL: { turn: [0.3, 0.3, 0] },
      armR: { turn: [0.6, 0, 0.25] }, armL: { turn: [-0.3, 0, -0.1] }, beard: { bend: [0.45, 0, 0.1] } },
    e5: { body: { turn: [0.31, 0, 0], move: [0, -0.012, 0.03] }, legR: { turn: [0.3, 0, 0], bend: [[-0.05, 0, 0], [0.1, 0, 0]] }, footR: { turn: [-0.6, 0, 0] }, legL: { turn: [-0.85, 0, 0], bend: [[-0.35, 0, 0], [0.75, 0, 0]] }, footL: { turn: [0.15, 0, 0] },
      chest: { turn: [0.22, 0.4, 0] }, head: { turn: [-0.15, -0.15, 0] }, wingR: { turn: [2.15, -1.0, -0.1], move: [0, 0.12, 0.18] }, wingL: { turn: [0.3, 0.3, 0] },
      armR: { turn: [0.6, 0, 0.25] }, armL: { turn: [-0.3, 0, -0.1] }, beard: { bend: [0.35, 0, 0.15] } },
    e6: { body: { turn: [0.25, 0, 0], move: [0, -0.01, 0.025] }, legR: { turn: [0.3, 0, 0], bend: [[-0.05, 0, 0], [0.1, 0, 0]] }, footR: { turn: [-0.6, 0, 0] }, legL: { turn: [-0.85, 0, 0], bend: [[-0.35, 0, 0], [0.75, 0, 0]] }, footL: { turn: [0.15, 0, 0] },
      chest: { turn: [0.25, 0.35, 0] }, head: { turn: [-0.12, -0.1, 0] }, wingR: { turn: [2.5, -0.9, 0], move: [0, 0.08, 0.13] }, armR: { turn: [0.4, 0, 0.2] }, armL: { turn: [-0.3, 0, 0] }, beard: { bend: [0.2, 0, 0] } },
    e7: { body: { turn: [0.12, 0, 0], move: [0, 0, 0.01] }, legR: { turn: [0.15, 0, 0], bend: [[-0.15, 0, 0], [0.3, 0, 0]] }, footR: { turn: [-0.3, 0, 0] },
      legL: { turn: [-0.4, 0, 0], bend: [[-0.3, 0, 0], [0.6, 0, 0]] }, footL: { turn: [0.1, 0, 0] },
      chest: { turn: [0.12, 0.15, 0] }, wingR: { turn: [1.2, -0.5, 0], move: [0, 0.03, 0.05] }, armR: { turn: [0.2, 0, 0.1] }, beard: { bend: [0.1, 0, 0] } },
    e8: plant(P(knees(0.3), { chest: { turn: [0.08, 0.05, 0] }, wingR: { turn: [0.3, -0.1, 0] }, beard: { bend: [0.05, 0, 0] } })),

    // 2L: crouching low tentacle lash
    cl0: plant(P(knees(1.3), { chest: { turn: [0.25, -0.05, 0] }, head: { turn: [-0.4, -0.1, 0] }, beard: { bend: [0.5, 0, 0] },
      armR: { turn: [-0.15, 0, 0], bend: [[0, 0, 0], [-0.45, 0, 0], [0, 0, 0]] }, armL: { turn: [-0.15, 0, 0], bend: [[0, 0, 0], [-0.45, 0, 0], [0, 0, 0]] }, ...wings('tuck', 'tuck') })),
    cl1: plant(P(knees(1.3), { chest: { turn: [0.35, 0.1, 0] }, head: { turn: [-0.15, 0.1, 0] }, beard: { bend: [0.2, 0.05, 0] },
      armR: { turn: [-0.15, 0, 0], bend: [[0, 0, 0], [-0.45, 0, 0], [0, 0, 0]] }, armL: { turn: [-0.15, 0, 0], bend: [[0, 0, 0], [-0.45, 0, 0], [0, 0, 0]] }, ...wings('tuck', 'tuck') })),
    clHit: plant(P(knees(1.35), { chest: { turn: [0.55, 0.3, 0] }, head: { turn: [0.1, 0.4, 0] }, beard: { bend: [[-0.55, 0.2, 0], [-0.45, 0.15, 0], [-0.3, 0.1, 0]] },
      armR: { turn: [-0.55, 0, 0], bend: [[0, 0, 0], [-0.4, 0, 0], [0, 0, 0]] }, armL: { turn: [-0.3, 0, -0.1], bend: [[0, 0, 0], [-0.45, 0, 0], [0, 0, 0]] }, ...wings('tuck', 'tuck') }), { extra: [0, 0, 0.03] }),
    cl3: plant(P(knees(1.3), { chest: { turn: [0.5, 0.25, 0] }, head: { turn: [0.0, 0.3, 0] }, beard: { bend: [[-0.2, 0.1, 0], [-0.1, 0.1, 0], [0.2, 0, 0]] },
      armR: { turn: [-0.45, 0, 0], bend: [[0, 0, 0], [-0.4, 0, 0], [0, 0, 0]] }, armL: { turn: [-0.2, 0, 0], bend: [[0, 0, 0], [-0.45, 0, 0], [0, 0, 0]] }, ...wings('tuck', 'tuck') }), { extra: [0, 0, 0.02] }),

    // 2H: low claw rake (sweep), the far claw in front along the floor
    sw0: plant(P(knees(1.3), { chest: { turn: [0.2, -0.3, 0] }, head: { turn: [-0.3, 0.1, 0] }, armL: { turn: [0.15, 0, -0.2], bend: [[0, 0, 0], [-0.5, 0, 0], [0, 0, 0]] },
      armR: { turn: [-0.45, 0, 0] }, beard: { bend: [0.2, 0, 0] }, ...wings('tuck', 'tuck') })),
    sw1: plant(P(knees(1.4), { chest: { turn: [0.25, -0.4, 0], squash: 0.95 }, head: { turn: [-0.35, 0.15, 0] }, armL: { turn: [0.2, -0.1, -0.15], bend: [[0, 0, 0], [-0.6, 0, 0], [0, 0, 0]] },
      armR: { turn: [-0.4, 0, 0] }, beard: { bend: [0.3, 0, 0] }, ...wings('tuck', 'tuck') })),
    sw3: plant(P(knees(1.4), { chest: { turn: [0.45, 0.0, 0] }, head: { turn: [-0.3, 0.1, 0] }, armL: { turn: [-0.4, 0.2, -0.5], bend: [[0, 0, 0], [-0.2, 0, 0], [0, 0, 0]] },
      armR: { turn: [-0.45, 0, 0] }, beard: { bend: [0.3, 0, 0] }, ...wings('tuck', 'tuck') }), { extra: [0, 0, 0.02] }),
    swHit: plant(P(knees(1.45), { chest: { turn: [0.75, 0.3, 0] }, head: { turn: [-0.45, 0.2, 0] }, armL: { turn: [-0.9, 0.35, -0.55], bend: [[0, 0, 0], [0.05, 0, 0], [0.2, 0, 0]] },
      armR: { turn: [-0.95, 0, 0.1] }, beard: { bend: [0.2, -0.2, 0] }, ...wings('up', 'up') }), { extra: [0, 0, 0.05] }),
    sw5: plant(P(knees(1.45), { chest: { turn: [0.75, 0.45, 0] }, head: { turn: [-0.45, 0.25, 0] }, armL: { turn: [-0.8, 0.7, -0.45], bend: [[0, 0, 0], [0.05, 0, 0], [0.2, 0, 0]] },
      armR: { turn: [-0.95, 0, 0.1] }, beard: { bend: [0.25, -0.3, 0] }, ...wings('up', 'up') }), { extra: [0, 0, 0.05] }),
    sw6: plant(P(knees(1.35), { chest: { turn: [0.55, 0.3, 0] }, head: { turn: [-0.35, 0.2, 0] }, armL: { turn: [-0.3, 0.5, -0.3], bend: [[0, 0, 0], [-0.2, 0, 0], [0, 0, 0]] },
      armR: { turn: [-0.7, 0, 0.1] }, beard: { bend: [0.2, -0.1, 0] }, ...wings('tuck', 'tuck') }), { extra: [0, 0, 0.03] }),

    // jL: air tentacle lash (legs tucked)
    jl0: { body: { move: [0, 0.1, 0] }, ...knees(0.9), chest: { turn: [-0.05, -0.05, 0] }, head: { turn: [-0.3, -0.1, 0] }, beard: { bend: [0.5, 0, 0] }, ...wings('up', 'up') },
    jl1: { body: { move: [0, 0.1, 0] }, ...knees(0.9), chest: { turn: [0.1, 0.1, 0] }, head: { turn: [-0.05, 0.1, 0] }, beard: { bend: [0.2, 0.05, 0] }, ...wings('up', 'up') },
    jlHit: { body: { move: [0, 0.1, 0] }, ...knees(0.95), chest: { turn: [0.35, 0.3, 0] }, head: { turn: [0.45, 0.4, 0] }, beard: { bend: [[-0.45, 0.2, 0], [-0.35, 0.15, 0], [-0.25, 0.1, 0]] },
      armR: { turn: [0.3, 0, 0.1] }, armL: { turn: [0.2, 0, -0.1] }, ...wings('high', 'high') },
    jl3: { body: { move: [0, 0.1, 0] }, ...knees(0.95), chest: { turn: [0.32, 0.28, 0] }, head: { turn: [0.4, 0.35, 0] }, beard: { bend: [[-0.3, 0.15, 0], [-0.2, 0.1, 0], [0, 0.05, 0]] },
      armR: { turn: [0.3, 0, 0.1] }, armL: { turn: [0.2, 0, -0.1] }, ...wings('high', 'high') },
    jl4: { body: { move: [0, 0.1, 0] }, ...knees(0.8), chest: { turn: [0.1, 0.1, 0] }, head: { turn: [0, 0.1, 0] }, beard: { bend: [0.2, 0, 0] }, ...wings('up', 'up') },

    // jH: air overhead claw, down in front
    jh0: { body: { move: [0, 0.1, 0] }, ...knees(0.85), chest: { turn: [-0.2, -0.1, 0] }, head: { turn: [-0.15, 0, 0] }, armL: { turn: [-2.3, 0, -0.35], bend: [[0, 0, 0], [-0.6, 0, 0], [0, 0, 0]] }, ...wings('up', 'up') },
    jh1: { body: { move: [0, 0.1, 0] }, ...knees(0.85), chest: { turn: [-0.3, -0.15, 0] }, head: { turn: [-0.2, 0, 0] }, armL: { turn: [-2.9, 0, -0.35], bend: [[0, 0, 0], [-0.7, 0, 0], [-0.3, 0, 0]] }, ...wings('high', 'high') },
    jh2: { body: { move: [0, 0.1, 0] }, ...knees(0.9), chest: { turn: [0.0, 0.1, 0] }, head: { turn: [0, 0.05, 0] }, armL: { turn: [-2.1, 0.1, -0.45], bend: [[0, 0, 0], [-0.3, 0, 0], [0, 0, 0]] }, ...wings('high', 'high') },
    jhHit: { body: { move: [0, 0.1, 0] }, ...knees(1.0), chest: { turn: [0.4, 0.3, 0] }, head: { turn: [0.15, 0.1, 0] }, armL: { turn: [-0.85, 0.25, -0.5], bend: [[0, 0, 0], [0.0, 0, 0], [0.3, 0, 0]] },
      armR: { turn: [0.3, 0, 0.1] }, beard: { bend: [0.3, 0, 0] }, wingR: { turn: [-0.5, 0.3, 0.6] }, wingL: { turn: [-0.2, -0.4, -0.7] } },
    jh4: { body: { move: [0, 0.1, 0] }, ...knees(1.0), chest: { turn: [0.45, 0.3, 0] }, head: { turn: [0.18, 0.1, 0] }, armL: { turn: [-0.6, 0.25, -0.5], bend: [[0, 0, 0], [0.0, 0, 0], [0.35, 0, 0]] },
      armR: { turn: [0.3, 0, 0.1] }, beard: { bend: [0.35, 0, 0] }, wingR: { turn: [-0.5, 0.3, 0.6] }, wingL: { turn: [-0.2, -0.4, -0.7] } },
    jh5: { body: { move: [0, 0.1, 0] }, ...knees(0.85), chest: { turn: [0.3, 0.15, 0] }, armL: { turn: [-0.3, 0.1, -0.3] }, beard: { bend: [0.3, 0, 0] }, ...wings('up', 'up') },
    jh6: { body: { move: [0, 0.09, 0] }, ...knees(0.7), chest: { turn: [0.1, 0.05, 0] }, armL: { turn: [-0.3, 0, -0.1] }, beard: { bend: [0.3, 0, 0] }, ...wings('up', 'up') },

    // throw: right claw grabs, hoists overhead, tentacles wrap, slams down in front
    t0: plant(P(knees(0.3), { chest: { turn: [0.1, 0.2, 0] }, armR: { turn: [-0.9, 0.4, 0.4], bend: [[0, 0, 0], [-0.3, 0, 0], [-0.3, 0, 0]] }, armL: { turn: [-0.8, 0, -0.3] }, beard: { bend: [0.2, 0, 0] } })),
    tGrab: plant(P(knees(0.35), { chest: { turn: [0.22, 0.38, 0] }, head: { turn: [0.05, 0.1, 0] }, armR: { turn: [-1.25, 0.45, 0.2], bend: [[0, 0, 0], [-0.25, 0, 0], [0.4, 0, 0]] },
      armL: { turn: [-1.1, 0.1, -0.45], bend: [[0, 0, 0], [-0.3, 0, 0], [0.3, 0, 0]] }, beard: { bend: [-0.2, 0, 0] } }), { extra: [0, 0, 0.03] }),
    tLift: plant(P(knees(0.5), { chest: { turn: [-0.05, 0.25, 0] }, head: { turn: [-0.15, 0.1, 0] }, armR: { turn: [-1.7, 0.4, 0.2], bend: [[0, 0, 0], [-0.4, 0, 0], [0.3, 0, 0]] },
      armL: { turn: [-1.6, 0.1, -0.45], bend: [[0, 0, 0], [-0.4, 0, 0], [0.3, 0, 0]] }, beard: { bend: [-0.3, 0, 0] }, ...wings('up', 'up') })),
    tHigh: plant(P(knees(0.1), { chest: { turn: [-0.3, 0.15, 0], squash: 1.04 }, head: { turn: [-0.35, 0.05, 0] }, armR: { turn: [-2.1, 0.4, 0.2], bend: [[0, 0, 0], [-0.3, 0, 0], [0.3, 0, 0]] },
      armL: { turn: [-2.1, -0.1, -0.65], bend: [[0, 0, 0], [-0.3, 0, 0], [0.3, 0, 0]] }, beard: { bend: [-0.55, 0, 0] }, ...wings('high', 'high') }), { lift: 0.01 }),
    tWrap: plant(P(knees(0.1), { chest: { turn: [-0.32, 0.15, 0], squash: 1.05 }, head: { turn: [-0.45, 0.05, 0] }, armR: { turn: [-2.2, 0.4, 0.2], bend: [[0, 0, 0], [-0.4, 0, 0], [0.3, 0, 0]] },
      armL: { turn: [-2.2, -0.1, -0.65], bend: [[0, 0, 0], [-0.4, 0, 0], [0.3, 0, 0]] }, beard: { bend: [[-0.5, 0, 0.2], [-0.5, 0, -0.2], [-0.4, 0, 0.3]] }, ...wings('high', 'high') }), { lift: 0.01 }),
    tSwing: plant(P(knees(0.3), { chest: { turn: [0.1, 0.3, 0] }, head: { turn: [-0.1, 0.1, 0] }, armR: { turn: [-2.0, 0.4, 0.2], bend: [[0, 0, 0], [-0.2, 0, 0], [0.2, 0, 0]] },
      armL: { turn: [-1.9, 0.15, -0.45], bend: [[0, 0, 0], [-0.2, 0, 0], [0.2, 0, 0]] }, beard: { bend: [-0.2, 0, 0] }, ...wings('up', 'up') }), { extra: [0, 0, 0.02] }),
    tSlam: plant(P(knees(0.85), { chest: { turn: [0.6, 0.35, 0], squash: 0.94 }, head: { turn: [-0.2, 0.15, 0] }, armR: { turn: [-0.7, 0.45, 0.2], bend: [[0, 0, 0], [0.0, 0, 0], [0.3, 0, 0]] },
      armL: { turn: [-0.6, 0.2, -0.45], bend: [[0, 0, 0], [0.0, 0, 0], [0.3, 0, 0]] }, beard: { bend: [0.3, 0, 0] }, ...wings('high', 'high') }), { extra: [0, 0, 0.05] }),
    tSet: plant(P(knees(0.55), { chest: { turn: [0.3, 0.2, 0] }, head: { turn: [-0.1, 0.1, 0] }, armR: { turn: [-0.4, 0.3, 0.1] }, armL: { turn: [-0.4, 0.1, -0.2] }, beard: { bend: [0.15, 0, 0] } }), { extra: [0, 0, 0.03] }),

    // ===== specials =====
    // Tidal Grasp: the face tentacles shoot out, seize, drag in and squeeze
    g0: plant(P(knees(0.35), { chest: { turn: [-0.15, -0.1, 0] }, head: { turn: [-0.35, -0.05, 0] }, beard: { bend: [0.6, 0, 0] },
      armR: { turn: [-0.5, 0, -0.5] }, armL: { turn: [-0.5, 0, 0.6] }, ...wings('up', 'up') }), { extra: [0, 0, -0.02] }),
    g1: plant(P(knees(0.45), { chest: { turn: [-0.2, -0.15, 0] }, head: { turn: [-0.45, -0.05, 0] }, beard: { bend: [0.75, 0, 0] },
      armR: { turn: [-0.7, 0, -0.6] }, armL: { turn: [-0.7, 0, 0.7] }, ...wings('high', 'high') }), { extra: [0, 0, -0.03] }),
    g2: plant(P(knees(0.4), { chest: { turn: [0.2, 0.25, 0] }, head: { turn: [0.2, 0.35, 0] }, beard: { bend: [-0.5, 0.2, 0] },
      armR: { turn: [-1.0, 0.4, 0.3] }, armL: { turn: [-1.0, 0.1, -0.5] }, ...wings('up', 'up') }), { extra: [0, 0, 0.03] }),
    gHit: plant(P(knees(0.45), { chest: { turn: [0.3, 0.35, 0] }, head: { turn: [0.4, 0.45, 0] }, beard: { bend: [[-0.6, 0.2, 0], [-0.5, 0.15, 0], [-0.4, 0.1, 0]] },
      armR: { turn: [-1.25, 0.5, 0.25], bend: [[0, 0, 0], [-0.1, 0, 0], [0.3, 0, 0]] }, armL: { turn: [-1.2, 0.15, -0.5], bend: [[0, 0, 0], [-0.1, 0, 0], [0.3, 0, 0]] },
      wingR: { turn: [0.6, 0.5, -0.2] }, wingL: { turn: [0.8, 0.2, -0.3] } }), { extra: [0, 0, 0.05] }),
    g4: plant(P(knees(0.45), { chest: { turn: [0.3, 0.35, 0] }, head: { turn: [0.38, 0.45, 0] }, beard: { bend: [[-0.55, 0.2, 0.1], [-0.4, 0.15, -0.1], [-0.2, 0.1, 0.1]] },
      armR: { turn: [-1.2, 0.5, 0.25], bend: [[0, 0, 0], [-0.3, 0, 0], [0.4, 0, 0]] }, armL: { turn: [-1.15, 0.15, -0.5], bend: [[0, 0, 0], [-0.3, 0, 0], [0.4, 0, 0]] },
      wingR: { turn: [0.6, 0.5, -0.2] }, wingL: { turn: [0.8, 0.2, -0.3] } }), { extra: [0, 0, 0.05] }),
    gDrag: plant(P(knees(0.45), { chest: { turn: [-0.05, 0.15, 0] }, head: { turn: [0.0, 0.2, 0] }, beard: { bend: [[0.0, 0.1, 0], [0.3, 0, 0], [0.4, 0, 0]] },
      armR: { turn: [-1.1, 0.5, 0.3], bend: [[0, 0, 0], [-0.9, 0, 0], [0.3, 0, 0]] }, armL: { turn: [-1.1, 0.2, -0.5], bend: [[0, 0, 0], [-0.9, 0, 0], [0.3, 0, 0]] }, ...wings('up', 'up') }), { extra: [0, 0, 0.0] }),
    gSqueeze: plant(P(knees(0.5), { chest: { turn: [0.15, 0.15, 0], squash: 0.94 }, head: { turn: [0.25, 0.2, 0] }, beard: { bend: [[0.2, 0, 0.3], [0.5, 0, -0.3], [0.5, 0, 0.3]] },
      armR: { turn: [-1.0, 0.6, 0.3], bend: [[0, 0, 0], [-1.2, 0, 0], [0.3, 0, 0]] }, armL: { turn: [-1.0, 0.3, -0.55], bend: [[0, 0, 0], [-1.2, 0, 0], [0.3, 0, 0]] }, ...wings('high', 'high') })),
    gSqueeze2: plant(P(knees(0.55), { chest: { turn: [0.2, 0.15, 0], squash: 0.9 }, head: { turn: [0.3, 0.2, 0] }, beard: { bend: [[0.3, 0, -0.3], [0.6, 0, 0.3], [0.5, 0, -0.3]] },
      armR: { turn: [-0.95, 0.65, 0.3], bend: [[0, 0, 0], [-1.35, 0, 0], [0.3, 0, 0]] }, armL: { turn: [-0.95, 0.35, -0.55], bend: [[0, 0, 0], [-1.35, 0, 0], [0.3, 0, 0]] }, ...wings('high', 'high') })),
    gToss: plant(P(knees(0.35), { chest: { turn: [0.3, 0.35, 0] }, head: { turn: [0.1, 0.3, 0] }, beard: { bend: [-0.35, 0.1, 0] },
      armR: { turn: [-1.35, 0.45, 0.2], bend: [[0, 0, 0], [0.0, 0, 0], [-0.3, 0, 0]] }, armL: { turn: [-1.3, 0.15, -0.5], bend: [[0, 0, 0], [0.0, 0, 0], [-0.3, 0, 0]] }, ...wings('up', 'up') }), { extra: [0, 0, 0.04] }),
    gEnd: plant(P(knees(0.25), { chest: { turn: [0.1, 0.1, 0] }, head: { turn: [0.05, 0.1, 0] }, beard: { bend: [0.15, 0, 0] }, armR: { turn: [-0.3, 0.1, 0] }, armL: { turn: [-0.3, 0, 0] } }), { extra: [0, 0, 0.01] }),

    // R'lyeh Rising: claws dig into the floor and wrench a monolith up
    r0: plant(P(knees(0.6), { chest: { turn: [0.45, 0.1, 0] }, head: { turn: [-0.2, 0.05, 0] }, beard: { bend: [0.2, 0, 0] },
      armR: { turn: [-0.3, 0.3, 0.2], bend: [[0, 0, 0], [-0.2, 0, 0], [0, 0, 0]] }, armL: { turn: [-0.35, 0.1, -0.35], bend: [[0, 0, 0], [-0.2, 0, 0], [0, 0, 0]] }, ...wings('tuck', 'tuck') })),
    rDig: plant(P(knees(1.3), { chest: { turn: [0.8, 0.2, 0], squash: 0.93 }, head: { turn: [-0.45, 0.1, 0] }, beard: { bend: [0.1, 0, 0] },
      armR: { turn: [-1.2, 0.4, 0.25], bend: [[0, 0, 0], [0.1, 0, 0], [0.3, 0, 0]] }, armL: { turn: [-1.25, 0.15, -0.45], bend: [[0, 0, 0], [0.1, 0, 0], [0.3, 0, 0]] }, ...wings('up', 'up') })),
    rDig2: plant(P(knees(1.35), { chest: { turn: [0.85, 0.2, 0], squash: 0.9 }, head: { turn: [-0.5, 0.1, 0] }, beard: { bend: [0.15, 0, 0.15] },
      armR: { turn: [-1.3, 0.4, 0.25], bend: [[0, 0, 0], [0.15, 0, 0], [0.4, 0, 0]] }, armL: { turn: [-1.35, 0.15, -0.45], bend: [[0, 0, 0], [0.15, 0, 0], [0.4, 0, 0]] }, ...wings('up', 'up') })),
    rWrench: plant(P(knees(0.55), { chest: { turn: [0.2, 0.2, 0] }, head: { turn: [-0.2, 0.1, 0] }, beard: { bend: [-0.2, 0, 0] },
      armR: { turn: [-1.4, 0.4, 0.25], bend: [[0, 0, 0], [-0.6, 0, 0], [0.2, 0, 0]] }, armL: { turn: [-1.4, 0.15, -0.45], bend: [[0, 0, 0], [-0.6, 0, 0], [0.2, 0, 0]] }, ...wings('high', 'high') })),
    rRise: plant(P(knees(-0.1), { chest: { turn: [-0.3, 0.15, 0], squash: 1.06 }, head: { turn: [-0.45, 0.1, 0] }, beard: { bend: [-0.6, 0, 0] },
      armR: { turn: [-1.9, 0, -0.85], bend: [[0, 0, 0], [-0.2, 0, 0], [-0.2, 0, 0]] }, armL: { turn: [-1.9, 0, 0.85], bend: [[0, 0, 0], [-0.2, 0, 0], [-0.2, 0, 0]] }, ...wings('high', 'high') }), { lift: 0.02 }),
    rHold: plant(P(knees(0.0), { chest: { turn: [-0.26, 0.15, 0], squash: 1.04 }, head: { turn: [-0.4, 0.1, 0] }, beard: { bend: [-0.45, 0, 0.15] },
      armR: { turn: [-1.85, 0, -0.9], bend: [[0, 0, 0], [-0.3, 0, 0], [-0.2, 0, 0]] }, armL: { turn: [-1.85, 0, 0.9], bend: [[0, 0, 0], [-0.3, 0, 0], [-0.2, 0, 0]] }, ...wings('high', 'high') }), { lift: 0.01 }),
    rDown: plant(P(knees(0.3), { chest: { turn: [0.0, 0.1, 0] }, head: { turn: [-0.15, 0.05, 0] }, beard: { bend: [-0.1, 0, 0] },
      armR: { turn: [-1.2, 0.2, 0.2], bend: [[0, 0, 0], [-0.4, 0, 0], [0, 0, 0]] }, armL: { turn: [-1.2, 0.1, -0.3], bend: [[0, 0, 0], [-0.4, 0, 0], [0, 0, 0]] }, ...wings('up', 'up') })),

    // Dream-Sending: claws to the temples, then thrust forward, palms open
    d0: plant(P(knees(0.3), { chest: { turn: [0.15, -0.05, 0] }, head: { turn: [0.3, 0, 0] }, beard: { bend: [0.3, 0, 0] },
      armR: { turn: [-1.6, 0.5, 0.3], bend: [[0, 0, 0], [-1.6, 0, 0], [0, 0, 0]] }, armL: { turn: [-1.6, -0.2, -0.3], bend: [[0, 0, 0], [-1.6, 0, 0], [0, 0, 0]] }, ...wings('tuck', 'tuck') })),
    d1: plant(P(knees(0.4), { chest: { turn: [0.25, -0.05, 0], squash: 0.96 }, head: { turn: [0.45, 0, 0] }, beard: { bend: [0.4, 0, 0] },
      armR: { turn: [-1.8, 0.5, 0.3], bend: [[0, 0, 0], [-1.8, 0, 0], [0, 0, 0]] }, armL: { turn: [-1.8, -0.2, -0.3], bend: [[0, 0, 0], [-1.8, 0, 0], [0, 0, 0]] }, ...wings('tuck', 'tuck') })),
    d2: plant(P(knees(0.4), { chest: { turn: [0.27, -0.05, 0], squash: 0.95 }, head: { turn: [0.5, 0, 0.05] }, beard: { bend: [0.45, 0, 0.1] },
      armR: { turn: [-1.85, 0.5, 0.3], bend: [[0, 0, 0], [-1.85, 0, 0], [0, 0, 0]] }, armL: { turn: [-1.85, -0.2, -0.3], bend: [[0, 0, 0], [-1.85, 0, 0], [0, 0, 0]] }, ...wings('tuck', 'tuck') })),
    d3: plant(P(knees(0.3), { chest: { turn: [-0.1, 0.1, 0] }, head: { turn: [-0.2, 0.15, 0] }, beard: { bend: [0.1, 0, 0] },
      armR: { turn: [-1.7, 0.5, 0.3], bend: [[0, 0, 0], [-1.2, 0, 0], [0, 0, 0]] }, armL: { turn: [-1.7, -0.1, -0.35], bend: [[0, 0, 0], [-1.2, 0, 0], [0, 0, 0]] }, ...wings('up', 'up') })),
    dCast: plant(P(knees(0.35), { chest: { turn: [0.15, 0.32, 0] }, head: { turn: [0.0, 0.3, 0] }, beard: { bend: [-0.55, 0.15, 0] },
      armR: { turn: [-1.45, 0.45, 0.15], bend: [[0, 0, 0], [0.0, 0, 0], [-0.5, 0, 0]] }, armL: { turn: [-1.4, 0.15, -0.5], bend: [[0, 0, 0], [0.0, 0, 0], [-0.5, 0, 0]] }, ...wings('high', 'high') }), { extra: [0, 0, 0.03] }),
    d5: plant(P(knees(0.35), { chest: { turn: [0.17, 0.32, 0] }, head: { turn: [0.02, 0.3, 0] }, beard: { bend: [-0.45, 0.1, 0.1] },
      armR: { turn: [-1.4, 0.45, 0.15], bend: [[0, 0, 0], [-0.1, 0, 0], [-0.4, 0, 0]] }, armL: { turn: [-1.35, 0.15, -0.5], bend: [[0, 0, 0], [-0.1, 0, 0], [-0.4, 0, 0]] }, ...wings('up', 'up') }), { extra: [0, 0, 0.03] }),
    d7: plant(P(knees(0.25), { chest: { turn: [0.1, 0.15, 0] }, head: { turn: [0.0, 0.15, 0] }, beard: { bend: [0.0, 0, 0] },
      armR: { turn: [-0.7, 0.2, 0.1] }, armL: { turn: [-0.7, 0.05, -0.2] } }), { extra: [0, 0, 0.015] }),

    // Madness, Call of the Deep: rears up with wings spread, then lunges, roaring, tentacles flung forward
    cd0: plant(P(knees(0.2), { chest: { turn: [-0.2, -0.05, 0] }, head: { turn: [-0.3, 0, 0] }, beard: { bend: [0.3, 0, 0] },
      armR: { turn: [-0.6, 0, -0.6] }, armL: { turn: [-0.6, 0, 0.7] }, ...wings('high', 'high') })),
    cd1: plant(P(knees(-0.05), { chest: { turn: [-0.35, -0.05, 0], squash: 1.06 }, head: { turn: [-0.5, 0, 0] }, beard: { bend: [[-0.3, 0, 0.3], [-0.3, 0, -0.3], [-0.3, 0, 0.3]] },
      armR: { turn: [-1.2, 0, -0.9] }, armL: { turn: [-1.2, 0, 1.0] }, wingR: { turn: [0.9, -0.2, -0.4] }, wingL: { turn: [1.7, 0.6, -0.6] } }), { lift: 0.015 }),
    cd2: plant(P(knees(-0.05), { chest: { turn: [-0.38, -0.05, 0], squash: 1.07 }, head: { turn: [-0.55, 0, 0] }, beard: { bend: [[-0.35, 0, -0.3], [-0.35, 0, 0.3], [-0.3, 0, -0.3]] },
      armR: { turn: [-1.3, 0, -1.0] }, armL: { turn: [-1.3, 0, 1.05] }, wingR: { turn: [0.95, -0.2, -0.45] }, wingL: { turn: [1.75, 0.6, -0.65] } }), { lift: 0.02 }),
    cd4: plant(P(knees(0.5), { chest: { turn: [-0.1, -0.1, 0], squash: 0.95 }, head: { turn: [-0.2, -0.05, 0] }, beard: { bend: [0.6, 0, 0] },
      armR: { turn: [-0.4, 0, -0.5], bend: [[0, 0, 0], [-0.8, 0, 0], [0, 0, 0]] }, armL: { turn: [-0.4, 0, 0.6], bend: [[0, 0, 0], [-0.8, 0, 0], [0, 0, 0]] }, ...wings('up', 'up') }), { extra: [0, 0, -0.03] }),
    cd5: plant(P(knees(0.55), { chest: { turn: [-0.12, -0.12, 0], squash: 0.93 }, head: { turn: [-0.25, -0.05, 0] }, beard: { bend: [0.7, 0, 0] },
      armR: { turn: [-0.35, 0, -0.55], bend: [[0, 0, 0], [-0.9, 0, 0], [0, 0, 0]] }, armL: { turn: [-0.35, 0, 0.65], bend: [[0, 0, 0], [-0.9, 0, 0], [0, 0, 0]] }, ...wings('up', 'up') }), { extra: [0, 0, -0.035] }),
    cdHit: plant(P(knees(0.5), { chest: { turn: [0.3, 0.35, 0] }, head: { turn: [0.35, 0.45, 0] }, beard: { bend: [[-0.65, 0.2, 0], [-0.55, 0.15, 0], [-0.45, 0.1, 0]] },
      armR: { turn: [-1.0, 0.3, -0.7] }, armL: { turn: [-1.0, 0.0, 0.9] }, ...wings('high', 'high') }), { extra: [0, 0, 0.06] }),
    cd7: plant(P(knees(0.5), { chest: { turn: [0.32, 0.35, 0] }, head: { turn: [0.38, 0.45, 0] }, beard: { bend: [[-0.6, 0.2, 0.15], [-0.5, 0.15, -0.15], [-0.4, 0.1, 0.15]] },
      armR: { turn: [-1.0, 0.3, -0.75] }, armL: { turn: [-1.0, 0.0, 0.95] }, ...wings('high', 'high') }), { extra: [0, 0, 0.06] }),
    cd9: plant(P(knees(0.4), { chest: { turn: [0.2, 0.2, 0] }, head: { turn: [0.1, 0.25, 0] }, beard: { bend: [-0.1, 0, 0] },
      armR: { turn: [-0.6, 0.1, -0.3] }, armL: { turn: [-0.6, 0, 0.4] }, wingR: { turn: [0.2, 1.0, 0] }, wingL: { turn: [0, -0.7, 0] } }), { extra: [0, 0, 0.03] }),

    // ===== wide =====
    // knockdown: flung back onto its back (falls to the screen's left, about the feet)
    kd0: plant(P(knees(0.2), { chest: { turn: [-0.45, -0.2, 0.1] }, head: { turn: [-0.45, -0.1, 0.1] }, beard: { bend: [-0.7, 0, 0.2] },
      armR: { turn: [-0.8, 0, -0.5] }, armL: { turn: [-0.8, 0, 0.6] }, wingR: { turn: [0.3, -0.3, -0.4] }, wingL: { turn: [0.4, 0.3, 0.4] } }), { extra: [0, 0, -0.02] }),
    kd1: { body: { turn: [-0.45, 0, 0], move: [0, 0.06, -0.04] }, ...knees(0.3), chest: { turn: [-0.3, -0.15, 0.1] }, head: { turn: [-0.3, 0, 0.1] }, beard: { bend: [-0.6, 0, 0.3] },
      armR: { turn: [-1.2, 0, -0.6] }, armL: { turn: [-1.2, 0, 0.7] }, legR: { turn: [-0.3, 0, 0], bend: [[-0.3, 0, 0], [0.6, 0, 0]] }, legL: { turn: [-0.5, 0, 0], bend: [[-0.3, 0, 0], [0.6, 0, 0]] },
      wingR: { turn: [0.3, -0.3, -0.4] }, wingL: { turn: [0.4, 0.3, 0.4] } },
    kd2: { body: { turn: [-0.95, 0, 0], move: [0, 0.2, -0.08] }, chest: { turn: [-0.2, -0.1, 0.1] }, head: { turn: [-0.15, 0, 0.1] }, beard: { bend: [-0.4, 0, 0.3] },
      armR: { turn: [-1.6, 0, -0.5] }, armL: { turn: [-1.6, 0, 0.6] }, legR: { turn: [-0.6, 0, 0], bend: [[-0.4, 0, 0], [0.8, 0, 0]] }, legL: { turn: [-0.8, 0, 0], bend: [[-0.4, 0, 0], [0.8, 0, 0]] },
      footR: { turn: [0.3, 0, 0] }, footL: { turn: [0.3, 0, 0] }, wingR: { turn: [0.2, -0.2, -0.3] }, wingL: { turn: [0.3, 0.2, 0.3] } },
    kd3: { body: { turn: [-1.35, 0, 0], move: [0, 0.3, -0.1] }, chest: { turn: [-0.1, -0.05, 0.05] }, head: { turn: [0.0, 0, 0.1] }, beard: { bend: [-0.1, 0, 0.2] },
      armR: { turn: [-1.4, 0, -0.6] }, armL: { turn: [-1.4, 0, 0.7] }, legR: { turn: [-0.7, 0, 0], bend: [[-0.4, 0, 0], [0.9, 0, 0]] }, legL: { turn: [-0.9, 0, 0], bend: [[-0.4, 0, 0], [0.9, 0, 0]] },
      footR: { turn: [0.3, 0, 0] }, footL: { turn: [0.3, 0, 0] }, wingR: { turn: [1.0, -0.3, -0.2] }, wingL: { turn: [1.7, 0.9, -0.5] } },
    kdImpact: { body: { turn: [-1.55, 0, 0], move: [0, 0.235, -0.12] }, chest: { turn: [0.1, 0, 0], squash: 0.9 }, head: { turn: [0.15, 0, 0.1] }, beard: { bend: [0.5, 0, 0.3] },
      armR: { turn: [0.5, 0, -0.9] }, armL: { turn: [0.5, 0, 1.0] }, legR: { turn: [-0.9, 0, 0], bend: [[-0.3, 0, 0], [0.7, 0, 0]] }, legL: { turn: [-1.1, 0, 0], bend: [[-0.3, 0, 0], [0.7, 0, 0]] },
      footR: { turn: [0.2, 0, 0] }, footL: { turn: [0.2, 0, 0] }, wingR: { turn: [1.0, -0.3, -0.2] }, wingL: { turn: [1.7, 0.9, -0.5] } },
    kdBounce: { body: { turn: [-1.42, 0, 0], move: [0, 0.32, -0.12] }, chest: { turn: [-0.1, 0, 0] }, head: { turn: [-0.1, 0, 0.15] }, beard: { bend: [-0.3, 0, 0.3] },
      armR: { turn: [0.2, 0, -0.7] }, armL: { turn: [0.2, 0, 0.8] }, legR: { turn: [-0.6, 0, 0], bend: [[-0.4, 0, 0], [0.9, 0, 0]] }, legL: { turn: [-0.8, 0, 0], bend: [[-0.4, 0, 0], [0.9, 0, 0]] },
      footR: { turn: [0.3, 0, 0] }, footL: { turn: [0.3, 0, 0] }, wingR: { turn: [1.0, -0.3, -0.2] }, wingL: { turn: [1.7, 0.9, -0.5] } },
    kdLie: { body: { turn: [-1.55, 0, 0], move: [0, 0.245, -0.12] }, chest: { turn: [0.05, 0, 0] }, head: { turn: [0.1, 0.1, 0.2] }, beard: { bend: [0.4, 0, 0.4] },
      armR: { turn: [0.7, 0, -1.0] }, armL: { turn: [0.7, 0, 1.1] }, legR: { turn: [-0.75, 0, 0], bend: [[-0.5, 0, 0], [1.0, 0, 0]] }, legL: { turn: [-0.95, 0, 0], bend: [[-0.5, 0, 0], [1.0, 0, 0]] },
      footR: { turn: [0.3, 0, 0] }, footL: { turn: [0.3, 0, 0] }, wingR: { turn: [1.0, -0.3, -0.2] }, wingL: { turn: [1.7, 0.9, -0.5] } },

    // horror, The Stars Are Right: rears with wings spread, gathers, eyes up, then reaches far with the open left claw
    hr0: plant(P(knees(0.1), { chest: { turn: [-0.3, 0, 0], squash: 1.05 }, head: { turn: [-0.45, 0, 0] }, beard: { bend: [[-0.3, 0, 0.3], [-0.3, 0, -0.3], [-0.3, 0, 0.3]] },
      armR: { turn: [-1.3, 0, -0.9] }, armL: { turn: [-1.3, 0, 1.0] }, wingR: { turn: [0.9, -0.2, -0.4] }, wingL: { turn: [1.7, 0.6, -0.6] } }), { lift: 0.01 }),
    hr1: plant(P(knees(0.05), { chest: { turn: [-0.36, 0, 0], squash: 1.07 }, head: { turn: [-0.55, 0, 0] }, beard: { bend: [[-0.4, 0, -0.3], [-0.4, 0, 0.3], [-0.4, 0, -0.3]] },
      armR: { turn: [-2.2, 0, -0.7] }, armL: { turn: [-2.2, 0, 0.8] }, wingR: { turn: [0.95, -0.2, -0.45] }, wingL: { turn: [1.75, 0.6, -0.65] } }), { lift: 0.015 }),
    hrGather: plant(P(knees(0.55), { chest: { turn: [0.35, 0.05, 0], squash: 0.94 }, head: { turn: [0.45, 0, 0] }, beard: { bend: [0.5, 0, 0] },
      armR: { turn: [-1.5, 0.5, 0.3], bend: [[0, 0, 0], [-1.7, 0, 0], [0, 0, 0]] }, armL: { turn: [-1.5, -0.2, -0.35], bend: [[0, 0, 0], [-1.7, 0, 0], [0, 0, 0]] }, ...wings('wrap', 'wrap') })),
    hrGather2: plant(P(knees(0.6), { chest: { turn: [0.4, 0.05, 0], squash: 0.92 }, head: { turn: [0.5, 0, 0.05] }, beard: { bend: [0.55, 0, 0.1] },
      armR: { turn: [-1.55, 0.5, 0.3], bend: [[0, 0, 0], [-1.8, 0, 0], [0, 0, 0]] }, armL: { turn: [-1.55, -0.2, -0.35], bend: [[0, 0, 0], [-1.8, 0, 0], [0, 0, 0]] }, ...wings('wrap', 'wrap') })),
    hrSnap: plant(P(knees(0.4), { chest: { turn: [-0.15, 0.15, 0], squash: 1.03 }, head: { turn: [-0.3, 0.2, 0] }, beard: { bend: [-0.5, 0, 0] },
      armR: { turn: [-0.8, 0.2, -0.6] }, armL: { turn: [-1.6, 0.1, 0.5], bend: [[0, 0, 0], [-0.8, 0, 0], [0, 0, 0]] }, ...wings('high', 'high') })),
    hrReach: { body: { turn: [0.28, 0, 0], move: [0, -0.01, 0.03] }, legR: { turn: [0.3, 0, 0], bend: [[-0.05, 0, 0], [0.1, 0, 0]] }, footR: { turn: [-0.6, 0, 0] }, legL: { turn: [-0.85, 0, 0], bend: [[-0.35, 0, 0], [0.75, 0, 0]] }, footL: { turn: [0.15, 0, 0] },
      chest: { turn: [0.15, 0.4, 0] }, head: { turn: [-0.15, 0.1, 0] }, beard: { bend: [[-0.4, 0.2, 0.1], [-0.3, 0.1, -0.1], [-0.2, 0.1, 0.1]] },
      armL: { turn: [-1.55, 0.35, -0.5], bend: [[0, 0, 0], [0.15, 0, 0], [-0.7, 0, 0]] }, armR: { turn: [0.4, 0, 0.3] }, wingR: { turn: [0.15, -0.3, -0.2] }, wingL: { turn: [0.85, 0.9, -0.5] } },
    hr8: { body: { turn: [0.3, 0, 0], move: [0, -0.012, 0.03] }, legR: { turn: [0.3, 0, 0], bend: [[-0.05, 0, 0], [0.1, 0, 0]] }, footR: { turn: [-0.6, 0, 0] }, legL: { turn: [-0.85, 0, 0], bend: [[-0.35, 0, 0], [0.75, 0, 0]] }, footL: { turn: [0.15, 0, 0] },
      chest: { turn: [0.17, 0.4, 0] }, head: { turn: [-0.13, 0.1, 0] }, beard: { bend: [[-0.35, 0.2, -0.1], [-0.25, 0.1, 0.1], [-0.2, 0.1, -0.1]] },
      armL: { turn: [-1.5, 0.35, -0.5], bend: [[0, 0, 0], [0.15, 0, 0], [-0.8, 0, 0]] }, armR: { turn: [0.4, 0, 0.3] }, wingR: { turn: [0.1, -0.3, -0.2] }, wingL: { turn: [0.8, 0.9, -0.5] } },
    hr10: plant(P(knees(0.3), { chest: { turn: [0.15, 0.15, 0] }, head: { turn: [0.0, 0.15, 0] }, beard: { bend: [0.0, 0, 0] },
      armL: { turn: [-0.6, 0.1, -0.3] }, armR: { turn: [0.1, 0, 0.1] }, ...wings('up', 'up') }), { extra: [0, 0, 0.01] }),

    // intro: crouched and wrapped in its wings, unfolds, rises, roars, settles
    inWrap: plant(P(knees(1.4), { chest: { turn: [0.6, 0, 0], squash: 0.9 }, head: { turn: [0.35, 0, 0] }, beard: { bend: [0.3, 0, 0] },
      armR: { turn: [-0.6, 0.3, 0.2], bend: [[0, 0, 0], [-1.2, 0, 0], [0, 0, 0]] }, armL: { turn: [-0.6, -0.2, -0.3], bend: [[0, 0, 0], [-1.2, 0, 0], [0, 0, 0]] }, ...wings('wrap', 'wrap') })),
    inStir: plant(P(knees(1.35), { chest: { turn: [0.55, 0.02, 0], squash: 0.92 }, head: { turn: [0.3, 0.05, 0] }, beard: { bend: [0.35, 0, 0.1] },
      armR: { turn: [-0.6, 0.3, 0.2], bend: [[0, 0, 0], [-1.2, 0, 0], [0, 0, 0]] }, armL: { turn: [-0.6, -0.2, -0.3], bend: [[0, 0, 0], [-1.2, 0, 0], [0, 0, 0]] },
      wingR: { turn: [0.45, 1.8, 0.0] }, wingL: { turn: [-0.25, -1.05, -0.8] } })),
    inOpen: plant(P(knees(1.0), { chest: { turn: [0.3, 0, 0] }, head: { turn: [0.05, 0, 0] }, beard: { bend: [0.2, 0, 0] },
      armR: { turn: [-0.5, 0, -0.5] }, armL: { turn: [-0.5, 0, 0.6] }, wingR: { turn: [0.5, 0.5, -0.2] }, wingL: { turn: [0.5, 0.2, -0.3] } })),
    inRise: plant(P(knees(0.0), { chest: { turn: [-0.2, 0, 0], squash: 1.05 }, head: { turn: [-0.25, 0, 0] }, beard: { bend: [-0.2, 0, 0] },
      armR: { turn: [-0.9, 0, -0.8] }, armL: { turn: [-0.9, 0, 0.9] }, ...wings('high', 'high') }), { lift: 0.01 }),
    inRoar: plant(P(knees(-0.05), { chest: { turn: [-0.35, 0.05, 0], squash: 1.07 }, head: { turn: [-0.55, 0.05, 0] }, beard: { bend: [[-0.45, 0, 0.3], [-0.4, 0, -0.3], [-0.35, 0, 0.3]] },
      armR: { turn: [-1.4, 0, -1.0] }, armL: { turn: [-1.4, 0, 1.05] }, wingR: { turn: [0.95, -0.2, -0.45] }, wingL: { turn: [1.75, 0.6, -0.65] } }), { lift: 0.015 }),
    inRoar2: plant(P(knees(-0.05), { chest: { turn: [-0.33, 0.05, 0], squash: 1.06 }, head: { turn: [-0.5, 0.05, 0] }, beard: { bend: [[-0.45, 0, -0.3], [-0.4, 0, 0.3], [-0.35, 0, -0.3]] },
      armR: { turn: [-1.35, 0, -1.0] }, armL: { turn: [-1.35, 0, 1.05] }, wingR: { turn: [0.9, -0.2, -0.4] }, wingL: { turn: [1.7, 0.6, -0.6] } }), { lift: 0.015 }),
    inSettle: plant(P(knees(0.3), { chest: { turn: [0.12, 0, 0], squash: 0.97 }, head: { turn: [0.05, 0, 0] }, beard: { bend: [0.1, 0, 0] } })),
  };

  // Clips. Keys are [frame, pose, ease]; on twos at 12 fps unless fps says otherwise. Frame counts per the contract
  // (design/clips/cthulhu.md); a one-shot's last key frame is its frame count - 1.
  const S = 'step';
  const clips = {
    // ---- G1 core ----
    idle: { ...idleClip(20, 'breathe'), fps: 8 },
    walk: { loop: true, keys: [[0, 'walkA'], [2, 'walkPassA'], [4, 'walkB'], [6, 'walkPassB'], [8, 'walkA']] },
    crouch: { keys: [[0, 'crouchDip', S], [1, 'crouch', 'out'], [2, 'crouchLow', S], [3, 'crouch']] },
    jump: { keys: [[0, 'jumpSquat', S], [1, 'jumpStretch', S], [2, 'jumpRise', S], [3, 'jumpPeak', S], [4, 'jumpFall', S], [5, 'jumpReach', S], [6, 'land', S], [7, 'landSettle']] },
    dash: { keys: [[0, 'dashBack', S], [1, 'dashGo', S], [2, 'dashGlide'], [3, 'dashGlide', S], [4, 'dashBrake', S], [5, 'landSettle']] },
    block: { keys: [[0, 'blockFlinch', S], [1, 'block', S], [2, 'blockHold']] },
    hit: { keys: [[0, 'hit0', S], [1, 'hit1', S], [2, 'hit2', S], [3, 'hit3']] },
    victory: { loop: true, keys: [[0, 'vicA'], [5, 'vicB'], [10, 'vicA'], [15, 'vicB'], [20, 'vicA']] },

    // ---- G2 normals ----
    '5L': { keys: [[0, 'l0', S], [1, 'l1', S], [2, 'lHit', S], [3, 'l3', S], [4, 'l4']] },
    '5M': { keys: [[0, 'm0', S], [1, 'm1', S], [2, 'm2', S], [3, 'mHit', S], [4, 'm4', S], [5, 'm5', S], [6, 'breathe']] },
    '5H': { keys: [[0, 'h0', S], [1, 'h1', S], [2, 'h2', S], [3, 'h3', S], [4, 'hHit', S], [5, 'h5', S], [6, 'h6', S], [7, 'h7', S], [8, 'breathe']] },
    '5E': { keys: [[0, 'e0', S], [1, 'e1', S], [2, 'e2', S], [3, 'e3', S], [4, 'eHit', S], [5, 'e5', S], [6, 'e6', S], [7, 'e7', S], [8, 'e8', S], [9, 'breathe']] },
    '2L': { keys: [[0, 'cl0', S], [1, 'cl1', S], [2, 'clHit', S], [3, 'cl3', S], [4, 'crouch']] },
    '2H': { keys: [[0, 'sw0', S], [1, 'sw1'], [3, 'sw3', S], [4, 'swHit', S], [5, 'sw5', S], [6, 'sw6', S], [7, 'crouchLow', S], [8, 'crouch']] },
    jL: { keys: [[0, 'jl0', S], [1, 'jl1', S], [2, 'jlHit', S], [3, 'jl3', S], [4, 'jl4']] },
    jH: { keys: [[0, 'jh0', S], [1, 'jh1', S], [2, 'jh2', S], [3, 'jhHit', S], [4, 'jh4', S], [5, 'jh5', S], [6, 'jh6']] },
    throw: { keys: [[0, 't0', S], [1, 'tGrab'], [2, 'tGrab', S], [3, 'tLift', S], [4, 'tHigh', S], [5, 'tWrap', S], [6, 'tSwing', S], [7, 'tSlam', S], [8, 'tSet', S], [9, 'landSettle']] },

    // ---- G3 specials + madness ----
    special1: { keys: [[0, 'g0', S], [1, 'g1', S], [2, 'g2', S], [3, 'gHit', S], [4, 'g4', S], [5, 'gDrag', S], [6, 'gSqueeze', S], [7, 'gSqueeze2', S], [8, 'gToss', S], [9, 'gEnd']] },
    special2: { keys: [[0, 'r0', S], [1, 'rDig', S], [2, 'rDig2', S], [3, 'rWrench', S], [4, 'rRise', S], [5, 'rHold', S], [6, 'rHold'], [7, 'rDown', S], [8, 'landSettle', S], [9, 'breathe']] },
    special3: { keys: [[0, 'd0', S], [1, 'd1', S], [2, 'd2', S], [3, 'd3', S], [4, 'dCast', S], [5, 'd5', S], [6, 'd5'], [7, 'd7', S], [8, 'landSettle', S], [9, 'breathe']] },
    madness: { keys: [[0, 'cd0', S], [1, 'cd1', S], [2, 'cd2'], [3, 'cd2', S], [4, 'cd4', S], [5, 'cd5', S], [6, 'cdHit', S], [7, 'cd7', S], [8, 'cd7', S], [9, 'cd9', S], [10, 'landSettle', S], [11, 'breathe']] },

    // ---- G4 wide ----
    knockdown: { keys: [[0, 'kd0', S], [1, 'kd1', S], [2, 'kd2', S], [3, 'kd3', S], [4, 'kdImpact', S], [5, 'kdBounce', S], [6, 'kdImpact', S], [7, 'kdLie'], [9, 'kdLie']] },
    horror: { keys: [[0, 'hr0', S], [1, 'hr1', S], [2, 'hrGather', S], [3, 'hrGather2'], [4, 'hrGather2', S], [5, 'hrSnap', S], [6, 'hrReach', S], [7, 'hr8'], [8, 'hr8', S], [9, 'hr10', S], [10, 'landSettle', S], [11, 'breathe']] },
    intro: { keys: [[0, 'inWrap'], [4, 'inWrap', S], [5, 'inStir', S], [6, 'inWrap', S], [7, 'inStir'], [9, 'inOpen'], [12, 'inRise'], [14, 'inRoar'], [17, 'inRoar2'], [18, 'inRise'], [20, 'inSettle'], [21, 'rest']] },
  };
  // Named wing spreads keep their place on screen when the chest hunches: take the chest's x turn off them.
  for (const pose of Object.values(poses)) {
    for (const wn of ['wingR', 'wingL']) {
      const wg = pose[wn];
      if (!wg?.hunch) continue;
      const cx = pose.chest?.turn?.[0] ?? 0;
      pose[wn] = { turn: [wg.turn[0] - cx, wg.turn[1], wg.turn[2]] };
    }
  }

  // calibration poses while keying (empty when delivered)
  const TEST = [
  ];
  TEST.forEach((t, k) => { poses[`zz${k}`] = t; });
  if (TEST.length) clips.zz = { ease: 'step', keys: TEST.map((t, k) => [k, `zz${k}`]) };
  return { poses, clips };
}
