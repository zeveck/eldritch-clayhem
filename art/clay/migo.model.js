// "The Mi-Go, Fungus from Yuggoth, as a spindly upright clay fighter 1.5 m tall: a salmon-pink fungus-crab on two
//  thin digitigrade legs with small dangling middle legs, a segmented abdomen, thin jointed arms ending in grey
//  pincers, big mauve bat-like membrane wings raised behind, and a convoluted, antenna-covered ellipsoid head."
// Eldritch Clayhem fighter. Strikers: L = right pincer (armR, near side), M = left pincer (armL, far side, swings in
// front of the body), H = right leg kick (legR, tip on footR), E = right wing buffet (wingR). Rig: see lib/crab.js.
// The brass cylinder is a separate prop: the left (far) pincer is left free to hold it.
import { crabLeg, pincerArm, membraneWing, jointedLimb, curlPath, rng, norm, lerp3, mergePose, idleClip, plantCrab, crabKnees, screenTurn } from './lib/crab.js';

export const meta = { name: 'migo', reference: '../../design/mockups/migo.png', light: 'studio', backdrop: 0xeedcc0 };

export function build(tk) {
  const { sd, op, piece, bead, root, onSurface } = tk;
  const PINK = 0xee9184, PINK_D = 0xd2747a, MAUVE = 0xa25c86, PALE = 0xf6b49c, GREY = 0x9c9eae, GREY_D = 0x7c7c90, EYE = 0xe8b640;
  const MAT = { detail: 1.7, prints: 0.8, shine: 0.15, scale: 7, wax: 0.55, tint: 0.8 };
  const SHELL = { detail: 1.2, prints: 0.5, shine: 0.3, scale: 7, wax: 0.4, tint: 0.5 };

  // ---- body (pelvis + segmented lower abdomen), pivot at the feet ----
  const body = root.part('body', { turn: [0, -0.6, 0] });          // game staging: ~34 deg toward the sprite camera
  const pelvis = sd.ellipsoid(0, 0.45, -0.01, 0.085, 0.065, 0.075);
  const segs = [];
  for (let i = 0; i < 3; i++) {
    const y = 0.555 - i * 0.04, z = 0.048 - i * 0.002, sc = 1 - i * 0.12;
    segs.push(sd.ellipsoid(0, y, z, 0.07 * sc, 0.028, 0.045 * sc));
  }
  body.add(piece(pelvis, PINK, { seed: 1, detail: 60, material: MAT }));
  body.add(piece(op.union(...segs), PINK_D, { seed: 2, detail: 75, lumps: 0.6, dents: 0.8, material: MAT }));
  body.attach('Core', [0, 0.56, 0.02]);

  // ---- legs: thin, digitigrade, clawed; near (right) foot a little back, far (left) a little forward ----
  for (const s of [-1, 1]) {
    const dz = s < 0 ? -0.025 : 0.025;
    const { foot, tip } = crabLeg(tk, body, {
      side: s, hip: [s * 0.07, 0.44, 0], knee: [s * 0.15, 0.31, 0.09 + dz], hock: [s * 0.17, 0.15, -0.04 + dz], ankle: [s * 0.18, 0.07, 0.0 + dz],
      r: [0.038, 0.03, 0.027, 0.023], skin: PINK, claw: GREY_D, mat: MAT, clawMat: SHELL, seed: s < 0 ? 10 : 20, toes: 3, toeLen: 0.05,
    });
    if (s < 0) foot.attach('Strike_H', tip);
    foot.attach(s < 0 ? 'FootR' : 'FootL', [s * 0.18, 0, dz + 0.03]);   // the sole's floor point (planting checks)
  }

  // ---- small middle legs dangling from the abdomen (twitch only) ----
  for (const s of [-1, 1]) {
    const tag = s < 0 ? 'R' : 'L';
    const R0 = [s * 0.05, 0.5, 0.06];
    const mid = body.part(`mid${tag}`, { at: R0 });
    const K = [s * 0.13, 0.49, 0.12], T = [s * 0.13, 0.37, 0.15];
    mid.add(piece(jointedLimb(tk, [R0, K, T], [0.022, 0.019, 0.015]), PINK, { seed: s < 0 ? 70 : 75, detail: 82, lumps: 0.5, material: MAT }));
    const hb = [T[0], T[1] + 0.005, T[2]];
    mid.add(piece(sd.coil([hb, [hb[0], hb[1] - 0.025, hb[2] + 0.012], [hb[0] - s * 0.005, hb[1] - 0.045, hb[2] + 0.002]], 0.016, 0.004), GREY_D, { seed: s < 0 ? 71 : 76, detail: 120, lumps: 0.3, material: SHELL }));
  }

  // ---- chest: thin thorax with a fungal frill under the head; pivot at the waist ----
  const chest = body.part('chest', { at: [0, 0.52, 0] });
  const thorax = op.blend(0.03,
    sd.ellipsoid(0, 0.6, 0.0, 0.085, 0.08, 0.07),
    sd.ellipsoid(0, 0.68, -0.01, 0.115, 0.06, 0.075),
    sd.sphere(-0.11, 0.68, 0.0, 0.04), sd.sphere(0.11, 0.68, 0.0, 0.04));
  chest.add(piece(thorax, PINK, { seed: 3, detail: 60, material: MAT }));
  // ventral plates down the front of the thorax
  const plates = [];
  for (let i = 0; i < 3; i++) plates.push(sd.ellipsoid(0, 0.66 - i * 0.04, 0.06 - i * 0.004, 0.06 - i * 0.008, 0.026, 0.025));
  chest.add(piece(op.union(...plates), PINK_D, { seed: 4, detail: 80, lumps: 0.5, dents: 0.6, material: MAT }));
  // a frill of fleshy fungal flaps round the neck
  const flaps = [];
  for (let i = 0; i < 7; i++) {
    const a = (i - 3) * 0.42;
    const c = [Math.sin(a) * 0.075, 0.725 - Math.abs(i - 3) * 0.004, Math.cos(a) * 0.055 + 0.0];
    flaps.push(op.move(op.rotateY(op.rotateX(sd.ellipsoid(0, 0, 0, 0.035, 0.03, 0.012), 0.5), a), c[0], c[1], c[2]));
  }
  chest.add(piece(op.union(...flaps), MAUVE, { seed: 5, detail: 75, lumps: 0.6, dents: 0.6, material: MAT }));

  // ---- head: convoluted ellipsoid covered in antennae; pivot at the neck, tipped forward ----
  const head = chest.part('head', { at: [0, 0.73, 0.02], turn: [0.18, 0.05, -0.05] });
  const HC = [0, 0.855, 0.03];
  const skullBase = sd.ellipsoid(HC[0], HC[1], HC[2], 0.1, 0.112, 0.104);
  // brain-like folds: wavy ridges seated on the surface
  const rand = rng(91), folds = [];
  for (let i = 0; i < 9; i++) {
    const lat = -0.15 + (i % 3) * 0.45 + rand() * 0.15, lon0 = rand() * Math.PI * 2;
    const pts = [];
    for (let j = 0; j < 11; j++) {
      const lon = lon0 + j * 0.16, la = lat + Math.sin(j * 1.3 + i) * 0.12;
      pts.push(onSurface(skullBase, HC, [Math.cos(la) * Math.sin(lon), Math.sin(la), Math.cos(la) * Math.cos(lon)], 0.004));
    }
    folds.push(sd.coil(pts, 0.017));
  }
  const skull = op.blend(0.008, skullBase, ...folds);
  head.add(piece(skull, PINK, { seed: 6, detail: 60, lumps: 0.6, dents: 0.8, material: MAT }));
  // antennae: short curling feelers over the top and sides, knobbed tips
  const ants = [];
  const r2 = rng(17);
  let n = 0, tries = 0;
  while (n < 14 && tries++ < 400) {
    const d = norm([r2() * 2 - 1, r2() * 1.4 - 0.2, r2() * 2 - 1]);
    if (d[1] < 0.05 || (d[2] > 0.75 && d[1] < 0.45)) continue;          // keep the front low face clear
    const base = onSurface(skullBase, HC, d, 0.006);
    const len = 0.07 + r2() * 0.04;
    const path = curlPath(base, [d[0], d[1] + 0.3, d[2]], [d[0], -0.6, d[2]], { len, k0: 2, k1: 30, n: 9 });
    ants.push(sd.coil(path, 0.015, 0.009), sd.sphere(...path[path.length - 1], 0.011));
    n++;
  }
  head.add(piece(op.union(...ants), PALE, { seed: 7, detail: 96, lumps: 0.3, dents: 0.2, material: MAT }));
  // a fleshy mauve lobe at the front (where a face would be) with two small brass bead eyes
  const lobe = op.skin(skullBase, sd.ellipsoid(HC[0], HC[1] - 0.075, HC[2] + 0.075, 0.05, 0.04, 0.05), 0.014);
  head.add(piece(lobe, MAUVE, { seed: 8, detail: 75, lumps: 0.4, dents: 0.3, material: MAT }));
  for (const s of [-1, 1]) head.add(bead(onSurface(skullBase, HC, [s * 0.5, -0.12, 1], -0.008), 0.016, EYE));
  head.attach('Head', [HC[0], HC[1] + 0.12, HC[2]]);

  // ---- pincer arms (L = right, M = left): thin, jointed, grey pincers held up and forward ----
  const armR = pincerArm(tk, chest, {
    side: -1, shoulder: [-0.12, 0.68, 0.0], elbow: [-0.21, 0.52, 0.0], wrist: [-0.18, 0.6, 0.15], aim: [0.05, 0.35, 1],
    skin: PINK, claw: GREY, mat: MAT, clawMat: SHELL, seed: 30, open: 0.4, size: 1.25,
  });
  armR.arm.attach('Strike_L', armR.tip);
  const armL = pincerArm(tk, chest, {
    side: 1, shoulder: [0.12, 0.68, 0.0], elbow: [0.21, 0.51, 0.02], wrist: [0.17, 0.57, 0.12], aim: [-0.1, 0.3, 1],
    skin: PINK, claw: GREY, mat: MAT, clawMat: SHELL, seed: 40, open: 0.3, size: 1.25,
  });
  armL.arm.attach('Strike_M', armL.tip);
  armL.arm.attach('LeftHand', lerp3(armL.at(0.06, 0, 0), armL.tip, 0.5));
  armR.arm.attach('RightHand', lerp3(armR.at(0.06, 0, 0), armR.tip, 0.5));

  // ---- wings (E = right wing): raised behind, swept back; pivots at the roots on the back ----
  for (const s of [-1, 1]) {
    const { wing, tip } = membraneWing(tk, chest, {
      side: s, root: [0.05, 0.71, -0.07], sweep: 0.8, lift: 0.3,
      knuckle: [0.08, 0.3], tips: [[0.43, 0.0], [0.3, -0.07], [0.15, -0.1]],
      membrane: MAUVE, bone: PINK_D, mat: MAT, seed: s < 0 ? 50 : 60,
    });
    if (s < 0) wing.attach('Strike_E', tip);
  }

  const poses = makePoses();
  return { poses, clips: makeClips(poses) };
}

// ================================================================================================================
// Animation (clip contract: design/clips/migo.md).
// Staging: body is turned -0.6 about y, so the model's forward (+Z) points toward the camera and the screen's right.
// Pose shorthands, resolved by resolvePoses() below:
//   wingR/wingL { sw: a, ex }   swing the wing by `a` in the screen's plane (+ back -> up -> over -> forward),
//                               through the body's and chest's turns (screenTurn in crab.js); ex = a local turn first
//   legR/legL   { sw: a, bend } swing the leg in the screen's plane (- forward / up, + back)
//   footR/footL                 turned automatically to keep the sole level unless the pose gives a turn or `sw`
//   _plant: { which, extra, lift }  keep the feet planted (plantCrab), after the swings are resolved
// A body `move` is in world space (+z = screen right); a body turn x tilts it along the screen about the feet.
// ================================================================================================================
const GEO = { R: { hip: [-0.07, 0.44, 0], ankle: [-0.18, 0.07, -0.025], rAnkle: 0.023 }, L: { hip: [0.07, 0.44, 0], ankle: [0.18, 0.07, 0.025], rAnkle: 0.023 } };
const P = mergePose;
const pl = (pose, o = {}) => ({ ...pose, _plant: o });
const knees = (k) => P(crabKnees('R', k), crabKnees('L', k));
const kn = (tag, k) => crabKnees(tag, k)[`leg${tag}`].bend;
// a lunge planted on the rear (right) foot: the front (left) foot steps out, the body tips into it
const lunge = (k, o = {}, extra = [0, 0, 0]) => pl(P({ body: { turn: [0.15 * k, 0, 0] }, legR: { sw: 0.3 * k }, legL: { sw: -0.38 * k, bend: kn('L', 0.2 * k) } }, o), { which: 'R', extra });
// a kick from the right leg, standing on the left
const kick = (a, lean, bends, o = {}) => pl(P({ body: { turn: [lean, 0, 0] }, legR: { sw: a, bend: bends } }, o), { which: 'L' });
// in the air (the anchor stays at the standing feet: the body is drawn above it)
const air = (h, o = {}) => P({ body: { move: [0, h, 0] } }, o);
const wingsRaw = (r, l = r, er, el) => ({ wingR: { sw: r, ...(er ? { ex: er } : {}) }, wingL: { sw: l, ...(el ? { ex: el } : {}) } });
// everyday wing swings: past ≈0.6 the wing rises over the head, so big raises are eased off (wingsRaw keeps them)
const soft = (a) => (a > 0.6 ? 0.6 + (a - 0.6) * 0.45 : a);
// the near (right) wing sits in front of the head from the sprite camera: past ≈0.45 it hides the face, so it stays
// back and lower; the far wing (behind the head) carries the big raises
const wings = (r, l = r, er, el) => wingsRaw(Math.min(soft(r), 0.45), soft(l), er, el);

function resolvePoses(poses) {
  for (const [name, pose] of Object.entries(poses)) {
    const bt = pose.body?.turn || [0, 0, 0];
    const bodyE = [bt[0], -0.6 + bt[1], bt[2]];
    const chestE = pose.chest?.turn || [0, 0, 0];
    const out = { ...pose };
    for (const w of ['wingR', 'wingL']) {
      const v = pose[w];
      if (v && v.sw != null) { const { sw, ex, ...rest } = v; out[w] = { ...rest, turn: screenTurn(sw, [bodyE, chestE], ex || [0, 0, 0]) }; }
    }
    for (const t of ['R', 'L']) {
      const v = pose[`leg${t}`];
      let legSw = 0, bx = 0;
      if (v && v.sw != null) { const { sw, ...rest } = v; legSw = sw; out[`leg${t}`] = { ...rest, turn: screenTurn(sw, [bodyE]) }; }
      const b = v?.bend; if (b) bx = Array.isArray(b[0]) ? b.reduce((a, q) => a + q[0], 0) : b[0];
      const f = pose[`foot${t}`];
      const legE = out[`leg${t}`]?.turn || [0, 0, 0];
      if (f && f.sw != null) { const { sw, ...rest } = f; out[`foot${t}`] = { ...rest, turn: screenTurn(sw, [bodyE, legE]) }; }
      else if (!f?.turn && (legSw || bt[0] || bx)) out[`foot${t}`] = { ...(f || {}), turn: screenTurn(-(legSw + bt[0] + bx * 0.85), [bodyE, legE]) };
    }
    delete out._plant;
    poses[name] = pose._plant ? plantCrab(GEO, out, { ...pose._plant, flat: false }) : out;
  }
  return poses;
}

function makePoses() {
  const breathe = {
    chest: { squash: 1.035, turn: [-0.04, 0, 0] },
    head: { turn: [0.05, 0, 0.03] },
    armR: { bend: [[-0.05, 0, 0], [-0.06, 0, 0], [0.05, 0, 0]] },
    armL: { bend: [[-0.04, 0, 0], [-0.06, 0, 0], [0.05, 0, 0]] },
    wingR: { turn: [0, 0.12, 0.05] },
    wingL: { turn: [0, -0.12, -0.05] },
    midR: { turn: [0.15, 0, 0] },
    midL: { turn: [0.12, 0, 0] },
  };
  const half = {
    chest: { squash: 1.015, turn: [-0.02, 0, 0] },
    head: { turn: [0.02, 0, 0.01] },
    wingR: { turn: [0, 0.05, 0.02] },
    wingL: { turn: [0, -0.05, -0.02] },
    midR: { turn: [0.06, 0, 0] },
    midL: { turn: [0.05, 0, 0] },
  };
  const mids = (a) => ({ midR: { turn: [a, 0, 0] }, midL: { turn: [a * 0.8, 0, 0] } });
  const settle = pl(P(knees(0.25), { chest: { turn: [0.08, 0, 0], squash: 0.98 }, head: { turn: [0.05, 0, 0] }, ...mids(0.1) }));

  const poses = {
    breathe, half, settle,

    // ---------------- G1 core ----------------
    // walk: a high-stepping skitter (contact R fwd / pass / contact L fwd / pass)
    walkA: pl(P({ legR: { sw: -0.32 }, legL: { sw: 0.3 }, chest: { turn: [0.06, -0.1, 0.03] }, head: { turn: [-0.03, 0.08, -0.03] },
      armR: { turn: [0.15, 0, 0] }, armL: { turn: [-0.15, 0, 0] }, ...wings(0.08, -0.05), ...mids(0.25) }), { lift: -0.005 }),
    walkPassA: pl(P({ legR: { sw: 0.05 }, legL: { sw: -0.15, bend: kn('L', 0.75) }, chest: { turn: [0.02, 0, 0] }, armR: { turn: [0.05, 0, 0] }, ...wings(-0.05, 0.08), ...mids(-0.1) }), { which: 'R', lift: 0.012 }),
    walkB: pl(P({ legL: { sw: -0.32 }, legR: { sw: 0.3 }, chest: { turn: [0.06, 0.1, -0.03] }, head: { turn: [-0.03, -0.08, 0.03] },
      armL: { turn: [0.15, 0, 0] }, armR: { turn: [-0.15, 0, 0] }, ...wings(0.08, -0.05), ...mids(0.25) }), { lift: -0.005 }),
    walkPassB: pl(P({ legL: { sw: 0.05 }, legR: { sw: -0.15, bend: kn('R', 0.75) }, chest: { turn: [0.02, 0, 0] }, armL: { turn: [0.05, 0, 0] }, ...wings(-0.05, 0.08), ...mids(-0.1) }), { which: 'L', lift: 0.012 }),

    // crouch: knees folded, wings tucked low, head down
    crouchDip: pl(P(knees(0.3), { chest: { turn: [0.08, 0, 0] }, ...mids(0.1) })),
    crouchLow: pl(P(knees(1.3), { chest: { turn: [0.36, 0, 0], squash: 0.93 }, head: { turn: [-0.25, 0, 0] },
      armR: { turn: [-0.25, 0, 0] }, armL: { turn: [-0.25, 0, 0] }, ...wings(-0.35, -0.3), ...mids(-0.3) })),
    crouch: pl(P(knees(1.15), { chest: { turn: [0.3, 0, 0] }, head: { turn: [-0.2, 0, 0] },
      armR: { turn: [-0.2, 0, 0] }, armL: { turn: [-0.2, 0, 0] }, ...wings(-0.28, -0.25), ...mids(-0.25) })),

    // jump (in place): squat, wing downbeat, rise, peak (spread), fall, reach, land
    jumpSquat: pl(P(knees(0.85), { chest: { turn: [0.28, 0, 0], squash: 0.93 }, head: { turn: [-0.2, 0, 0] }, armR: { turn: [0.2, 0, 0] }, armL: { turn: [0.15, 0, 0] }, ...wings(1.3, 1.2), ...mids(-0.3) })),
    jumpStretch: pl(P({ legR: { sw: 0.15, bend: kn('R', -0.1) }, legL: { sw: 0.15, bend: kn('L', -0.1) }, footR: { sw: 0.45 }, footL: { sw: 0.45 },
      chest: { turn: [-0.12, 0, 0], squash: 1.07 }, head: { turn: [-0.15, 0, 0] }, armR: { turn: [-0.4, 0, 0] }, armL: { turn: [-0.35, 0, 0] }, ...wings(-0.55, -0.5), ...mids(0.4) }), { lift: 0.035 }),
    jumpRise: air(0.1, { ...knees(0.45), legR: { bend: kn('R', 0.45), sw: 0.15 }, legL: { bend: kn('L', 0.45), sw: 0.15 }, chest: { turn: [0.0, 0, 0] }, armR: { turn: [-0.25, 0, 0] }, armL: { turn: [-0.2, 0, 0] }, ...wings(0.5, 0.45), ...mids(0.5) }),
    jumpPeak: air(0.14, { legR: { bend: kn('R', 0.95), sw: -0.2 }, legL: { bend: kn('L', 0.95), sw: -0.25 }, chest: { turn: [0.12, 0, 0] }, head: { turn: [-0.1, 0, 0] },
      armR: { turn: [-0.2, 0, 0] }, armL: { turn: [-0.15, 0, 0] }, ...wings(1.25, 1.15), ...mids(-0.2) }),
    jumpFall: air(0.1, { legR: { bend: kn('R', 0.4), sw: -0.1 }, legL: { bend: kn('L', 0.4), sw: -0.15 }, head: { turn: [-0.08, 0, 0] },
      armR: { turn: [-0.45, 0, 0] }, armL: { turn: [-0.4, 0, 0] }, ...wings(1.65, 1.55), ...mids(0.4) }),
    jumpReach: air(0.035, { legR: { bend: kn('R', 0.1), sw: -0.1 }, legL: { bend: kn('L', 0.1), sw: -0.15 }, chest: { turn: [-0.05, 0, 0] },
      armR: { turn: [-0.4, 0, 0] }, armL: { turn: [-0.35, 0, 0] }, ...wings(1.0, 0.95), ...mids(0.5) }),
    land: pl(P(knees(1.1), { chest: { turn: [0.38, 0, 0], squash: 0.88 }, head: { turn: [-0.3, 0, 0] }, armR: { turn: [-0.2, 0, -0.1] }, armL: { turn: [-0.2, 0, 0.1] }, ...wings(0.7, 0.65), ...mids(-0.4) })),

    // dash: a wing-powered skim (also the air dash)
    dashBack: pl(P(knees(0.55), { chest: { turn: [-0.12, 0, 0] }, head: { turn: [0.08, 0, 0] }, armR: { turn: [0.25, 0, 0] }, armL: { turn: [0.25, 0, 0] }, ...wings(1.35, 1.25), ...mids(0.2) })),
    dashGo: pl(P({ body: { turn: [0.4, 0, 0] }, legR: { sw: 0.55, bend: kn('R', 0.3) }, legL: { sw: 0.1, bend: kn('L', 0.5) }, chest: { turn: [0.15, 0, 0] }, head: { turn: [-0.35, 0, 0] },
      armR: { turn: [-0.1, 0.2, 0] }, armL: { turn: [-0.15, 0.1, 0] }, ...wings(-0.55, -0.5), ...mids(0.6) }), { which: 'L', extra: [0, 0, 0.02] }),
    dashGlide: air(0.03, { body: { turn: [0.5, 0, 0], move: [0, 0.06, 0.03] }, legR: { sw: 0.75, bend: kn('R', 0.35) }, legL: { sw: 0.55, bend: kn('L', 0.5) }, chest: { turn: [0.1, 0, 0] }, head: { turn: [-0.4, 0, 0] },
      armR: { turn: [-0.1, 0.2, 0] }, armL: { turn: [-0.15, 0.1, 0] }, ...wings(0.25, 0.2), ...mids(0.8) }),
    dashGlide2: air(0.03, { body: { turn: [0.5, 0, 0], move: [0, 0.065, 0.03] }, legR: { sw: 0.8, bend: kn('R', 0.4) }, legL: { sw: 0.6, bend: kn('L', 0.55) }, chest: { turn: [0.1, 0, 0] }, head: { turn: [-0.4, 0, 0] },
      armR: { turn: [-0.1, 0.2, 0] }, armL: { turn: [-0.15, 0.1, 0] }, ...wings(-0.3, -0.35), ...mids(0.9) }),
    dashBrake: pl(P({ body: { turn: [-0.18, 0, 0] }, legL: { sw: -0.45, bend: kn('L', 0.2) }, legR: { sw: 0.1, bend: kn('R', 0.5) }, chest: { turn: [0.05, 0, 0], squash: 0.95 }, head: { turn: [0.1, 0, 0] },
      armR: { turn: [-0.35, 0, 0] }, armL: { turn: [-0.35, 0, 0] }, ...wings(2.0, 1.9), ...mids(-0.3) }), { which: 'L' }),

    // block: pincers crossed in front of the head, far pincer in front
    blockFlinch: pl(P(knees(0.35), { chest: { turn: [-0.08, -0.1, 0] }, head: { turn: [0.15, 0, 0] },
      armR: { turn: [-1.0, 0.3, 0], bend: [[0, 0, 0], [-0.4, 0, 0], [0, 0, 0]] }, armL: { turn: [-1.0, -0.1, -0.2], bend: [[0, 0, 0], [-0.4, 0, 0], [0, 0, 0]] }, ...wings(0.3, 0.3), ...mids(-0.2) })),
    block: pl(P(knees(0.45), { chest: { turn: [0.12, 0.05, 0] }, head: { turn: [0.2, 0, 0] },
      armR: { turn: [-1.3, 0.5, 0], bend: [[0, 0, 0], [-0.6, 0, 0], [0, 0, 0]] }, armL: { turn: [-1.25, -0.15, -0.3], bend: [[0, 0, 0], [-0.5, 0, 0], [0, 0, 0]] }, ...wings(0.55, 0.45), ...mids(-0.3) })),
    blockHold: pl(P(knees(0.5), { chest: { turn: [0.16, 0.05, 0], squash: 0.98 }, head: { turn: [0.22, 0, 0] },
      armR: { turn: [-1.3, 0.5, 0], bend: [[0, 0, 0], [-0.65, 0, 0], [0, 0, 0]] }, armL: { turn: [-1.25, -0.15, -0.3], bend: [[0, 0, 0], [-0.55, 0, 0], [0, 0, 0]] }, ...wings(0.6, 0.5), ...mids(-0.3) })),

    // hit: head snapped back, wings flung up
    hit0: pl(P(knees(0.2), { body: { turn: [-0.12, 0, 0] }, chest: { turn: [-0.35, -0.15, 0.08] }, head: { turn: [-0.45, -0.1, 0.12] },
      armR: { turn: [0.5, -0.2, 0.3] }, armL: { turn: [0.4, 0, -0.3] }, ...wings(1.1, 1.0), ...mids(0.6) }), { extra: [0, 0, -0.02] }),
    hit1: pl(P(knees(0.35), { body: { turn: [-0.18, 0, 0] }, chest: { turn: [-0.45, -0.2, 0.1] }, head: { turn: [-0.35, -0.15, 0.15] },
      armR: { turn: [0.6, -0.2, 0.35] }, armL: { turn: [0.5, 0, -0.35] }, ...wings(1.4, 1.3), ...mids(0.8) }), { extra: [0, 0, -0.035] }),
    hit2: pl(P(knees(0.3), { body: { turn: [-0.06, 0, 0] }, chest: { turn: [-0.15, -0.08, 0.04] }, head: { turn: [-0.1, -0.05, 0.05] },
      armR: { turn: [0.25, 0, 0.1] }, armL: { turn: [0.2, 0, -0.1] }, ...wings(0.5, 0.45), ...mids(0.3) }), { extra: [0, 0, -0.015] }),
    hit3: pl(P(knees(0.12), { chest: { turn: [-0.04, 0, 0] }, ...wings(0.1, 0.1) })),

    // victory: the brass cylinder held up in the left pincer, wings buzzing, the right pincer clacking
    vicA: pl(P(knees(0.05), { chest: { turn: [-0.15, 0.15, 0], squash: 1.04 }, head: { turn: [-0.2, -0.15, 0.2] },
      armL: { turn: [-0.75, 0.35, 0], bend: [[0, 0, 0], [-0.1, 0, 0], [0.1, 0, 0]] }, armR: { turn: [-0.7, 0.5, 0], bend: [[0, 0, 0], [-0.5, 0, 0], [0, 0, 0]] }, ...wings(1.0, 0.9), ...mids(0.4) }), { lift: 0.005 }),
    vicB: pl(P(knees(0.12), { chest: { turn: [-0.12, 0.12, 0], squash: 1.02 }, head: { turn: [-0.15, -0.2, 0.28] },
      armL: { turn: [-0.7, 0.35, 0], bend: [[0, 0, 0], [-0.1, 0, 0], [0.15, 0, 0]] }, armR: { turn: [-0.4, 0.5, 0], bend: [[0, 0, 0], [-0.1, 0, 0], [0, 0, 0]] }, ...wings(0.55, 0.5), ...mids(0.1) })),

    // ---------------- G2 normals ----------------
    // 5L: right pincer snip with a lunge
    l0: pl(P(knees(0.25), { chest: { turn: [-0.05, -0.25, 0] }, head: { turn: [0, 0.15, 0] }, armR: { turn: [0.35, -0.35, 0], bend: [[0, 0, 0], [-0.4, 0, 0], [0, 0, 0]] }, ...wings(0.25, 0.2), ...mids(0.2) })),
    l1: pl(P(knees(0.35), { chest: { turn: [-0.05, -0.35, 0] }, head: { turn: [0, 0.2, 0] }, armR: { turn: [0.45, -0.45, 0], bend: [[0, 0, 0], [-0.5, 0, 0], [0, 0, 0]] }, ...wings(0.3, 0.25), ...mids(0.3) })),
    lHit: lunge(1.1, { chest: { turn: [0.3, 0.6, 0] }, head: { turn: [-0.15, -0.35, 0] }, armR: { turn: [-0.25, 0.65, 0.3], bend: [[0, 0, 0], [0.1, 0, 0], [0, 0, 0]] }, armL: { turn: [0.25, 0, 0] }, ...wings(-0.2, -0.25), ...mids(0.6) }),
    l3: lunge(0.8, { chest: { turn: [0.25, 0.45, 0] }, head: { turn: [-0.1, -0.25, 0] }, armR: { turn: [-0.2, 0.5, 0.25] }, armL: { turn: [0.2, 0, 0] }, ...wings(-0.1, -0.12), ...mids(0.3) }),
    l4: lunge(0.3, { chest: { turn: [0.1, 0.15, 0] }, head: { turn: [0, -0.08, 0] }, armR: { turn: [0, 0.15, 0.1] }, ...mids(0.1) }),

    // 5M: left (far) pincer thrust, in front, with a lunge
    m0: pl(P(knees(0.25), { chest: { turn: [-0.05, -0.3, 0] }, head: { turn: [0, 0.15, 0] }, armL: { turn: [0.3, -0.4, 0], bend: [[0, 0, 0], [-0.4, 0, 0], [0, 0, 0]] }, ...wings(0.3, 0.3), ...mids(0.2) })),
    m1: pl(P(knees(0.4), { chest: { turn: [-0.1, -0.4, 0] }, head: { turn: [0.05, 0.2, 0] }, armL: { turn: [0.45, -0.5, 0], bend: [[0, 0, 0], [-0.5, 0, 0], [0, 0, 0]] }, armR: { turn: [-0.2, 0, 0] }, ...wings(0.4, 0.4), ...mids(0.3) })),
    m2: lunge(0.4, { chest: { turn: [0.1, -0.1, 0] }, armL: { turn: [0.1, -0.1, 0] }, ...wings(0.2, 0.2), ...mids(0.4) }),
    mHit: lunge(1.2, { chest: { turn: [0.42, 0.05, 0] }, head: { turn: [-0.2, 0, 0] }, armL: { turn: [-0.3, 0.35, 0], bend: [[0, 0, 0], [0.1, 0, 0], [0, 0, 0]] }, armR: { turn: [0.3, -0.1, 0] }, ...wings(-0.25, -0.3), ...mids(0.7) }),
    m4: lunge(1.1, { chest: { turn: [0.4, 0.05, 0] }, head: { turn: [-0.18, 0, 0] }, armL: { turn: [-0.28, 0.3, 0] }, armR: { turn: [0.3, -0.1, 0] }, ...wings(-0.15, -0.2), ...mids(0.4) }),
    m5: lunge(0.6, { chest: { turn: [0.25, 0.03, 0] }, head: { turn: [-0.1, 0, 0] }, armL: { turn: [-0.15, 0.15, 0] }, armR: { turn: [0.15, 0, 0] }, ...mids(0.2) }),

    // 5H: right leg thrust kick (chamber, kick, hold, retract)
    h0: pl(P(knees(0.2), { body: { turn: [-0.05, 0, 0] }, chest: { turn: [-0.1, 0, 0] }, ...wings(0.4, 0.35), ...mids(0.2) }), { which: 'L' }),
    h1: kick(-0.9, -0.1, kn('R', 0.9), { chest: { turn: [-0.05, 0.15, 0] }, armR: { turn: [-0.3, 0, 0] }, ...wings(0.9, 0.85), ...mids(0.4) }),
    h2: kick(-1.2, -0.15, kn('R', 1.1), { chest: { turn: [-0.05, 0.2, 0] }, armR: { turn: [-0.35, 0, 0] }, ...wings(1.2, 1.1), ...mids(0.5) }),
    h3: kick(-1.25, -0.18, kn('R', 1.15), { chest: { turn: [-0.03, 0.22, 0] }, armR: { turn: [-0.35, 0, 0] }, ...wings(1.3, 1.2), ...mids(0.5) }),
    hHit: kick(-1.5, -0.22, [[0, 0, 0], [-0.4, 0, 0], [0.3, 0, 0]], { footR: { turn: [1.2, 0, 0] }, chest: { turn: [0.12, 0.3, 0] }, head: { turn: [0, -0.1, 0] }, armR: { turn: [0.2, 0, 0] }, armL: { turn: [-0.1, 0, 0] }, ...wings(0.3, 0.25), ...mids(0.8) }),
    h5: kick(-1.55, -0.24, [[0, 0, 0], [-0.45, 0, 0], [0.35, 0, 0]], { footR: { turn: [1.25, 0, 0] }, chest: { turn: [0.14, 0.3, 0] }, head: { turn: [0, -0.1, 0] }, armR: { turn: [0.2, 0, 0] }, armL: { turn: [-0.1, 0, 0] }, ...wings(0.2, 0.15), ...mids(0.9) }),
    h6: kick(-1.1, -0.15, kn('R', 1.0), { chest: { turn: [0.05, 0.15, 0] }, ...wings(0.5, 0.45), ...mids(0.4) }),
    h7: kick(-0.4, -0.05, kn('R', 0.6), { chest: { turn: [0.05, 0.05, 0] }, ...wings(0.25, 0.2), ...mids(0.2) }),

    // 5E: right wing buffet, overhead: low and back, up, over the head, down in front; a lunge step under it
    e0: pl(P(knees(0.3), { chest: { turn: [-0.05, -0.2, 0] }, head: { turn: [0.05, 0.1, 0] }, armR: { turn: [0.3, 0, 0] }, ...wings(-0.45, 0.2), ...mids(0.2) }), { extra: [0, 0, -0.01] }),
    e1: pl(P(knees(0.45), { chest: { turn: [-0.08, -0.3, 0], squash: 0.97 }, head: { turn: [0.08, 0.12, 0] }, armR: { turn: [0.35, 0, 0] }, ...wings(-0.7, 0.3), ...mids(0.3) }), { extra: [0, 0, -0.02] }),
    e2: lunge(0.4, { chest: { turn: [-0.1, -0.1, 0] }, head: { turn: [-0.1, 0, 0] }, armR: { turn: [0.4, 0, 0] }, ...wingsRaw(0.7, 0.5), ...mids(0.4) }),
    e3: lunge(0.75, { chest: { turn: [-0.05, 0.1, 0] }, head: { turn: [-0.05, -0.05, 0] }, armR: { turn: [0.45, 0, 0] }, armL: { turn: [0.15, 0, 0] }, ...wingsRaw(1.45, 0.6), ...mids(0.5) }),
    e4: lunge(1.0, { chest: { turn: [0.1, 0.25, 0] }, head: { turn: [0.05, -0.1, 0] }, armR: { turn: [0.5, 0, 0] }, armL: { turn: [0.25, 0, 0] }, ...wingsRaw(2.1, 0.5), ...mids(0.6) }),
    eHit: lunge(1.2, { chest: { turn: [0.3, 0.35, 0] }, head: { turn: [0.15, -0.15, 0] }, armR: { turn: [0.5, 0, 0] }, armL: { turn: [0.3, 0, 0] }, wingR: { sw: 2.65, move: [0, 0.02, 0.06] }, wingL: { sw: 0.3 }, ...mids(0.8) }),
    e6: lunge(1.2, { chest: { turn: [0.34, 0.35, 0] }, head: { turn: [0.18, -0.15, 0] }, armR: { turn: [0.5, 0, 0] }, armL: { turn: [0.3, 0, 0] }, wingR: { sw: 2.9, move: [0, 0.02, 0.06] }, wingL: { sw: 0.25 }, ...mids(0.6) }),
    e7: lunge(0.8, { chest: { turn: [0.2, 0.2, 0] }, head: { turn: [0.1, -0.1, 0] }, armR: { turn: [0.3, 0, 0] }, ...wingsRaw(2.0, 0.3), ...mids(0.3) }),
    e8: lunge(0.35, { chest: { turn: [0.08, 0.08, 0] }, ...wingsRaw(0.9, 0.2), ...mids(0.15) }),

    // 2L: low right pincer jab from the crouch
    cl0: pl(P(knees(1.15), { chest: { turn: [0.25, -0.25, 0] }, head: { turn: [-0.2, 0.1, 0] }, armR: { turn: [0.2, -0.3, 0], bend: [[0, 0, 0], [-0.4, 0, 0], [0, 0, 0]] }, armL: { turn: [-0.2, 0, 0] }, ...wings(-0.28, -0.25), ...mids(-0.2) })),
    cl1: pl(P(knees(1.2), { chest: { turn: [0.3, -0.3, 0] }, head: { turn: [-0.22, 0.12, 0] }, armR: { turn: [0.3, -0.4, 0], bend: [[0, 0, 0], [-0.5, 0, 0], [0, 0, 0]] }, armL: { turn: [-0.2, 0, 0] }, ...wings(-0.3, -0.25), ...mids(-0.2) })),
    clHit: pl(P(knees(1.1), { body: { turn: [0.12, 0, 0] }, legR: { sw: 0.35, bend: kn('R', 1.0) }, legL: { sw: -0.5, bend: kn('L', 1.1) }, chest: { turn: [0.55, 0.6, 0] }, head: { turn: [-0.35, -0.3, 0] }, armR: { turn: [0.2, 0.7, 0.25] }, armL: { turn: [0.1, 0, 0] }, ...wings(-0.45, -0.4), ...mids(0.4) }), { which: 'R' }),
    cl3: pl(P(knees(1.1), { body: { turn: [0.08, 0, 0] }, legR: { sw: 0.25, bend: kn('R', 1.05) }, legL: { sw: -0.35, bend: kn('L', 1.1) }, chest: { turn: [0.5, 0.45, 0] }, head: { turn: [-0.3, -0.2, 0] }, armR: { turn: [0.2, 0.55, 0.2] }, armL: { turn: [0.0, 0, 0] }, ...wings(-0.38, -0.33), ...mids(0.2) }), { which: 'R' }),
    // 2H: low sweep with the right leg along the floor (from the crouch, standing on the folded left leg)
    sw0: pl(P(knees(1.15), { chest: { turn: [0.3, -0.2, 0] }, head: { turn: [-0.2, 0.1, 0] }, armR: { turn: [-0.2, 0, 0] }, armL: { turn: [-0.2, 0, 0] }, ...wings(0.1, 0.05), ...mids(-0.2) })),
    sw1: pl(P(knees(1.25), { legR: { sw: 0.35, bend: kn('R', 1.1) }, chest: { turn: [0.32, -0.3, 0], squash: 0.95 }, head: { turn: [-0.22, 0.12, 0] }, armR: { turn: [-0.25, 0, 0] }, armL: { turn: [-0.25, 0, 0] }, ...wings(0.5, 0.45), ...mids(-0.3) }), { which: 'L' }),
    sw3: pl(P({ legL: { bend: kn('L', 1.3) }, legR: { sw: -0.4, bend: kn('R', 0.9) }, chest: { turn: [0.35, 0.0, 0] }, head: { turn: [-0.2, 0, 0] }, armR: { turn: [-0.2, 0, 0] }, armL: { turn: [-0.2, 0, 0] }, ...wings(0.7, 0.6), ...mids(0) }), { which: 'L' }),
    swHit: pl(P({ body: { turn: [-0.15, 0, 0] }, legL: { bend: kn('L', 1.35) }, legR: { sw: -1.15, bend: [[0, 0, 0], [-0.35, 0, 0], [0.25, 0, 0]] }, footR: { turn: [1.6, 0, 0] }, chest: { turn: [0.45, 0.3, 0] }, head: { turn: [-0.3, -0.15, 0] },
      armR: { turn: [-0.3, 0, 0] }, armL: { turn: [-0.3, 0, 0] }, ...wings(0.35, 0.3), ...mids(0.6) }), { which: 'L' }),
    sw5: pl(P({ body: { turn: [-0.17, 0, 0] }, legL: { bend: kn('L', 1.35) }, legR: { sw: -1.2, bend: [[0, 0, 0], [-0.4, 0, 0], [0.3, 0, 0]] }, footR: { turn: [1.65, 0, 0] }, chest: { turn: [0.47, 0.35, 0] }, head: { turn: [-0.3, -0.15, 0] },
      armR: { turn: [-0.3, 0, 0] }, armL: { turn: [-0.3, 0, 0] }, ...wings(0.25, 0.2), ...mids(0.7) }), { which: 'L' }),
    sw6: pl(P({ legL: { bend: kn('L', 1.3) }, legR: { sw: -0.6, bend: kn('R', 0.8) }, chest: { turn: [0.35, 0.15, 0] }, head: { turn: [-0.22, -0.05, 0] }, armR: { turn: [-0.2, 0, 0] }, armL: { turn: [-0.2, 0, 0] }, ...wings(0.1, 0.05), ...mids(0.3) }), { which: 'L' }),

    // jL: air pincer stab down and forward (legs tucked, wings up)
    jl0: air(0.14, { legR: { bend: kn('R', 0.95), sw: -0.2 }, legL: { bend: kn('L', 0.95), sw: -0.25 }, chest: { turn: [0.0, -0.25, 0] }, head: { turn: [-0.05, 0.12, 0] }, armR: { turn: [-0.3, -0.3, 0], bend: [[0, 0, 0], [-0.5, 0, 0], [0, 0, 0]] }, ...wings(1.3, 1.2), ...mids(-0.2) }),
    jl1: air(0.14, { legR: { bend: kn('R', 1.0), sw: -0.2 }, legL: { bend: kn('L', 1.0), sw: -0.25 }, chest: { turn: [-0.05, -0.3, 0] }, head: { turn: [-0.05, 0.15, 0] }, armR: { turn: [-0.45, -0.35, 0], bend: [[0, 0, 0], [-0.6, 0, 0], [0, 0, 0]] }, ...wings(1.45, 1.35), ...mids(-0.2) }),
    jlHit: air(0.14, { body: { turn: [0.3, 0, 0], move: [0, 0.14, 0.04] }, legR: { bend: kn('R', 0.9), sw: 0.2 }, legL: { bend: kn('L', 0.9), sw: 0.1 }, chest: { turn: [0.3, 0.6, 0] }, head: { turn: [0.0, -0.35, 0] }, armR: { turn: [0.1, 0.7, 0.3] }, armL: { turn: [0.2, 0, 0] }, ...wings(-0.5, -0.55), ...mids(0.6) }),
    jl3: air(0.14, { body: { turn: [0.27, 0, 0], move: [0, 0.14, 0.035] }, legR: { bend: kn('R', 0.9), sw: 0.15 }, legL: { bend: kn('L', 0.9), sw: 0.05 }, chest: { turn: [0.28, 0.55, 0] }, head: { turn: [0.0, -0.3, 0] }, armR: { turn: [0.1, 0.65, 0.3] }, armL: { turn: [0.2, 0, 0] }, ...wings(-0.2, -0.25), ...mids(0.5) }),
    jl4: air(0.14, { body: { turn: [0.1, 0, 0] }, legR: { bend: kn('R', 0.9), sw: -0.1 }, legL: { bend: kn('L', 0.9), sw: -0.15 }, chest: { turn: [0.2, 0.2, 0] }, head: { turn: [0, -0.1, 0] }, armR: { turn: [0.0, 0.3, 0.1] }, ...wings(1.2, 1.1), ...mids(0.1) }),

    // jH: air stomp-kick down and forward with the right leg
    jh0: air(0.14, { legR: { bend: kn('R', 1.1), sw: -0.4 }, legL: { bend: kn('L', 0.95), sw: -0.25 }, chest: { turn: [0.0, 0, 0] }, ...wings(1.3, 1.2), ...mids(-0.2) }),
    jh1: air(0.15, { body: { turn: [-0.1, 0, 0] }, legR: { bend: kn('R', 1.25), sw: -0.8 }, legL: { bend: kn('L', 1.0), sw: -0.3 }, chest: { turn: [-0.05, 0.1, 0] }, armR: { turn: [-0.3, 0, 0] }, ...wings(1.5, 1.4), ...mids(-0.3) }),
    jh2: air(0.15, { body: { turn: [-0.15, 0, 0] }, legR: { bend: kn('R', 1.3), sw: -0.9 }, legL: { bend: kn('L', 1.0), sw: -0.3 }, chest: { turn: [-0.05, 0.15, 0] }, armR: { turn: [-0.35, 0, 0] }, ...wings(1.6, 1.5), ...mids(-0.3) }),
    jhHit: air(0.15, { body: { turn: [-0.1, 0, 0] }, legR: { sw: -1.1, bend: [[0, 0, 0], [-0.3, 0, 0], [0.2, 0, 0]] }, footR: { turn: [1.5, 0, 0] }, legL: { bend: kn('L', 1.0), sw: -0.2 }, chest: { turn: [0.15, 0.25, 0] }, armR: { turn: [0.1, 0, 0] }, ...wings(0.7, 0.6), ...mids(0.7) }),
    jh4: air(0.15, { body: { turn: [-0.12, 0, 0] }, legR: { sw: -1.15, bend: [[0, 0, 0], [-0.35, 0, 0], [0.25, 0, 0]] }, footR: { turn: [1.55, 0, 0] }, legL: { bend: kn('L', 1.0), sw: -0.2 }, chest: { turn: [0.17, 0.25, 0] }, armR: { turn: [0.1, 0, 0] }, ...wings(0.9, 0.8), ...mids(0.8) }),
    jh5: air(0.14, { body: { turn: [-0.1, 0, 0] }, legR: { bend: kn('R', 0.8), sw: -0.4 }, legL: { bend: kn('L', 0.9), sw: -0.2 }, chest: { turn: [0.08, 0.1, 0] }, ...wings(1.2, 1.1), ...mids(0.3) }),
    jh6: air(0.13, { legR: { bend: kn('R', 0.7), sw: -0.2 }, legL: { bend: kn('L', 0.7), sw: -0.2 }, chest: { turn: [0.05, 0, 0] }, ...wings(1.35, 1.25), ...mids(0.1) }),

    // throw: both pincers grab (the foe hangs from Strike_M), wings beat, hoist overhead, slam down in front
    t0: lunge(0.4, { chest: { turn: [0.1, 0.1, 0] }, armL: { turn: [-0.2, 0.2, 0] }, armR: { turn: [-0.15, 0.45, 0.2] }, ...wings(0.4, 0.35), ...mids(0.3) }),
    tGrab: lunge(1.0, { chest: { turn: [0.35, 0.15, 0] }, head: { turn: [-0.15, -0.05, 0] }, armL: { turn: [-0.3, 0.3, 0] }, armR: { turn: [-0.2, 0.6, 0.3] }, ...wings(0.1, 0.05), ...mids(0.6) }),
    tPull: lunge(0.5, { chest: { turn: [0.1, 0.05, 0] }, armL: { turn: [-0.55, 0.2, 0], bend: [[0, 0, 0], [-0.3, 0, 0], [0, 0, 0]] }, armR: { turn: [-0.45, 0.4, 0.2], bend: [[0, 0, 0], [-0.3, 0, 0], [0, 0, 0]] }, ...wings(0.9, 0.85), ...mids(0.3) }),
    tHoist: pl(P(knees(0.1), { chest: { turn: [-0.15, 0.05, 0], squash: 1.04 }, head: { turn: [-0.2, 0, 0] }, armL: { turn: [-1.0, 0.2, 0] }, armR: { turn: [-0.9, 0.4, 0.2] }, ...wings(-0.45, -0.4), ...mids(0.5) }), { lift: 0.02 }),
    tHigh: air(0.05, { legR: { bend: kn('R', 0.3), sw: 0.1 }, legL: { bend: kn('L', 0.3), sw: 0.05 }, chest: { turn: [-0.3, 0.05, 0], squash: 1.05 }, head: { turn: [-0.35, 0, 0] }, armL: { turn: [-1.75, 0.2, 0] }, armR: { turn: [-1.6, 0.4, 0.2] }, ...wings(1.5, 1.4), ...mids(0.7) }),
    tSwing: lunge(0.8, { chest: { turn: [0.2, 0.15, 0] }, head: { turn: [-0.05, 0, 0] }, armL: { turn: [-0.9, 0.3, 0] }, armR: { turn: [-0.8, 0.5, 0.2] }, ...wings(-0.3, -0.3), ...mids(0.5) }),
    tSlam: lunge(1.1, { body: { turn: [0.25, 0, 0] }, chest: { turn: [0.55, 0.15, 0], squash: 0.95 }, head: { turn: [-0.3, 0, 0] }, armL: { turn: [0.35, 0.35, 0] }, armR: { turn: [0.35, 0.55, 0.2] }, ...wings(0.9, 0.85), ...mids(0.8) }),
    tSet: lunge(0.6, { chest: { turn: [0.3, 0.1, 0] }, head: { turn: [-0.15, 0, 0] }, armL: { turn: [0.1, 0.2, 0] }, armR: { turn: [0.1, 0.3, 0.1] }, ...wings(0.4, 0.35), ...mids(0.3) }),

    // ---------------- G3 specials + madness ----------------
    // special1 Brain Cylinder: the cylinder (at LeftHand) swung low and lobbed up and forward
    c0: pl(P(knees(0.2), { chest: { turn: [-0.05, 0.05, 0] }, head: { turn: [0.15, 0.1, 0.1] }, armL: { turn: [-0.45, 0.1, 0] }, ...wings(0.35, 0.3), ...mids(0.2) })),
    c1: pl(P(knees(0.55), { chest: { turn: [0.25, -0.15, 0] }, head: { turn: [-0.1, 0.1, 0] }, armL: { turn: [0.6, 0.0, 0] }, armR: { turn: [-0.3, 0, 0] }, ...wings(0.7, 0.65), ...mids(0.3) })),
    c2: pl(P(knees(0.7), { chest: { turn: [0.35, -0.25, 0] }, head: { turn: [-0.15, 0.15, 0] }, armL: { turn: [0.95, -0.1, 0] }, armR: { turn: [-0.35, 0, 0] }, ...wings(0.9, 0.85), ...mids(0.3) })),
    c3: lunge(0.3, { chest: { turn: [0.1, 0.05, 0] }, head: { turn: [-0.1, 0, 0] }, armL: { turn: [-0.2, 0.25, 0] }, ...wings(0.3, 0.3), ...mids(0.5) }),
    cThrow: lunge(0.7, { chest: { turn: [-0.05, 0.2, 0], squash: 1.03 }, head: { turn: [-0.25, -0.05, 0] }, armL: { turn: [-1.25, 0.35, 0], bend: [[0, 0, 0], [0.15, 0, 0], [-0.2, 0, 0]] }, armR: { turn: [0.2, 0, 0] }, ...wings(-0.3, -0.35), ...mids(0.8) }),
    c5: lunge(0.6, { chest: { turn: [-0.03, 0.18, 0] }, head: { turn: [-0.22, -0.05, 0] }, armL: { turn: [-1.35, 0.35, 0], bend: [[0, 0, 0], [0.15, 0, 0], [-0.3, 0, 0]] }, armR: { turn: [0.2, 0, 0] }, ...wings(0.1, 0.05), ...mids(0.5) }),
    c7: lunge(0.3, { chest: { turn: [0.05, 0.08, 0] }, head: { turn: [-0.1, 0, 0] }, armL: { turn: [-0.6, 0.2, 0] }, ...wings(0.4, 0.35), ...mids(0.2) }),

    // special2 Wing-Glide (air): rear up, then dive diagonally down and forward, right foot leading
    g0: air(0.14, { legR: { bend: kn('R', 1.0), sw: -0.2 }, legL: { bend: kn('L', 1.0), sw: -0.25 }, chest: { turn: [-0.1, 0, 0] }, head: { turn: [-0.1, 0, 0] }, armR: { turn: [-0.3, 0, 0] }, armL: { turn: [-0.3, 0, 0] }, ...wings(1.5, 1.4), ...mids(-0.3) }),
    g1: air(0.15, { body: { turn: [-0.15, 0, 0] }, legR: { bend: kn('R', 1.2), sw: -0.4 }, legL: { bend: kn('L', 1.2), sw: -0.4 }, chest: { turn: [-0.15, 0, 0] }, head: { turn: [-0.15, 0, 0] }, armR: { turn: [-0.5, 0, 0] }, armL: { turn: [-0.5, 0, 0] }, ...wings(1.8, 1.7), ...mids(-0.4) }),
    g2: air(0.16, { body: { turn: [-0.2, 0, 0] }, legR: { bend: kn('R', 1.3), sw: -0.6 }, legL: { bend: kn('L', 1.3), sw: -0.5 }, chest: { turn: [-0.1, 0.1, 0] }, head: { turn: [-0.1, 0, 0] }, armR: { turn: [-0.4, 0, 0] }, armL: { turn: [-0.4, 0, 0] }, ...wings(2.0, 1.9), ...mids(-0.4) }),
    gDive: air(0.17, { body: { turn: [-0.5, 0, 0], move: [0, 0.17, 0.06] }, legR: { sw: -0.75, bend: [[0, 0, 0], [-0.3, 0, 0], [0.2, 0, 0]] }, footR: { turn: [1.6, 0, 0] }, legL: { bend: kn('L', 1.2), sw: -0.4 },
      chest: { turn: [0.55, 0.2, 0] }, head: { turn: [0.2, -0.1, 0] }, armR: { turn: [0.3, 0.2, 0] }, armL: { turn: [0.2, 0.1, 0] }, ...wings(-0.15, -0.2), ...mids(0.9) }),
    gDive2: air(0.17, { body: { turn: [-0.5, 0, 0], move: [0, 0.175, 0.06] }, legR: { sw: -0.78, bend: [[0, 0, 0], [-0.3, 0, 0], [0.2, 0, 0]] }, footR: { turn: [1.6, 0, 0] }, legL: { bend: kn('L', 1.2), sw: -0.42 },
      chest: { turn: [0.55, 0.2, 0] }, head: { turn: [0.22, -0.1, 0] }, armR: { turn: [0.3, 0.2, 0] }, armL: { turn: [0.2, 0.1, 0] }, ...wings(0.25, 0.2), ...mids(1.0) }),
    gDive3: air(0.17, { body: { turn: [-0.5, 0, 0], move: [0, 0.17, 0.06] }, legR: { sw: -0.76, bend: [[0, 0, 0], [-0.3, 0, 0], [0.2, 0, 0]] }, footR: { turn: [1.6, 0, 0] }, legL: { bend: kn('L', 1.2), sw: -0.4 },
      chest: { turn: [0.55, 0.2, 0] }, head: { turn: [0.2, -0.1, 0] }, armR: { turn: [0.3, 0.2, 0] }, armL: { turn: [0.2, 0.1, 0] }, ...wings(-0.35, -0.4), ...mids(0.8) }),
    gUp: air(0.14, { body: { turn: [-0.15, 0, 0] }, legR: { bend: kn('R', 0.6), sw: -0.2 }, legL: { bend: kn('L', 0.6), sw: -0.2 }, chest: { turn: [0.0, 0.05, 0] }, armR: { turn: [-0.3, 0, 0] }, armL: { turn: [-0.3, 0, 0] }, ...wings(1.6, 1.5), ...mids(0.3) }),
    gUp2: air(0.12, { legR: { bend: kn('R', 0.4), sw: -0.1 }, legL: { bend: kn('L', 0.4), sw: -0.1 }, armR: { turn: [-0.3, 0, 0] }, armL: { turn: [-0.3, 0, 0] }, ...wings(1.0, 0.95), ...mids(0.2) }),

    // special3 Spore Cloud: hunch and shiver (pumping spores), rear, then thrust the head forward and clap the wings
    p0: pl(P(knees(0.35), { chest: { turn: [0.3, 0, 0], squash: 0.96 }, head: { turn: [0.25, 0, 0.12] }, armR: { turn: [0.2, 0, 0] }, armL: { turn: [0.2, 0, 0] }, ...wings(0.9, 0.85), ...mids(-0.3) })),
    p1: pl(P(knees(0.4), { chest: { turn: [0.32, 0, 0], squash: 0.95 }, head: { turn: [0.28, 0.1, -0.15] }, armR: { turn: [0.2, 0, 0] }, armL: { turn: [0.2, 0, 0] }, ...wings(1.0, 0.95), ...mids(0.2) })),
    p2: pl(P(knees(0.4), { chest: { turn: [0.32, 0, 0], squash: 0.95 }, head: { turn: [0.28, -0.1, 0.15] }, armR: { turn: [0.2, 0, 0] }, armL: { turn: [0.2, 0, 0] }, ...wings(1.1, 1.05), ...mids(-0.3) })),
    p3: pl(P(knees(0.15), { chest: { turn: [-0.25, 0, 0], squash: 1.05 }, head: { turn: [-0.3, 0, 0] }, armR: { turn: [-0.5, 0, -0.2] }, armL: { turn: [-0.5, 0, 0.2] }, ...wings(1.6, 1.5), ...mids(0.5) }), { lift: 0.005 }),
    pPuff: lunge(0.6, { chest: { turn: [0.4, 0.25, 0] }, head: { turn: [0.35, -0.1, 0] }, armR: { turn: [0.4, 0, 0.2] }, armL: { turn: [0.4, 0, -0.1] }, ...wingsRaw(-0.6, 2.4), ...mids(0.9) }),
    p5: lunge(0.6, { chest: { turn: [0.42, 0.25, 0] }, head: { turn: [0.38, -0.1, 0] }, armR: { turn: [0.4, 0, 0.2] }, armL: { turn: [0.4, 0, -0.1] }, ...wingsRaw(-0.65, 2.5), ...mids(0.7) }),
    p6: lunge(0.4, { chest: { turn: [0.25, 0.15, 0] }, head: { turn: [0.15, -0.05, 0] }, ...wingsRaw(-0.2, 1.3), ...mids(0.3) }),

    // madness Whispers in Darkness: wings buzzing, listening, pincers to the head, then both pincers snap at the foe's head
    w0: pl(P(knees(0.25), { chest: { turn: [-0.1, -0.1, 0] }, head: { turn: [-0.1, 0.1, 0.3] }, armR: { turn: [-0.3, 0, 0] }, armL: { turn: [-0.3, 0, 0] }, ...wingsRaw(0.45, 1.4), ...mids(0.5) })),
    w1: pl(P(knees(0.25), { chest: { turn: [-0.12, -0.1, 0] }, head: { turn: [-0.1, 0.12, 0.34] }, armR: { turn: [-0.3, 0, 0] }, armL: { turn: [-0.3, 0, 0] }, ...wingsRaw(-0.3, 0.6), ...mids(-0.3) })),
    w2: pl(P(knees(0.3), { chest: { turn: [-0.15, -0.15, 0] }, head: { turn: [-0.15, 0.15, -0.3] }, armR: { turn: [-0.4, 0, 0] }, armL: { turn: [-0.4, 0, 0] }, ...wingsRaw(0.45, 1.5), ...mids(0.5) })),
    w3: pl(P(knees(0.3), { chest: { turn: [-0.15, -0.15, 0] }, head: { turn: [-0.15, 0.15, -0.34] }, armR: { turn: [-0.4, 0, 0] }, armL: { turn: [-0.4, 0, 0] }, ...wingsRaw(-0.35, 0.7), ...mids(-0.3) })),
    wGather: pl(P(knees(0.45), { chest: { turn: [0.15, -0.25, 0], squash: 0.96 }, head: { turn: [0.25, 0.15, 0] }, armR: { turn: [-1.25, 0.1, 0], bend: [[0, 0, 0], [-0.5, 0, 0], [0, 0, 0]] }, armL: { turn: [-1.2, -0.3, -0.2], bend: [[0, 0, 0], [-0.5, 0, 0], [0, 0, 0]] }, ...wings(1.5, 1.4), ...mids(0.6) })),
    wGather2: pl(P(knees(0.5), { chest: { turn: [0.2, -0.3, 0], squash: 0.95 }, head: { turn: [0.3, 0.2, 0] }, armR: { turn: [-1.3, 0.1, 0], bend: [[0, 0, 0], [-0.55, 0, 0], [0, 0, 0]] }, armL: { turn: [-1.25, -0.3, -0.2], bend: [[0, 0, 0], [-0.55, 0, 0], [0, 0, 0]] }, ...wings(1.1, 1.0), ...mids(-0.3) })),
    wHit: lunge(1.25, { chest: { turn: [0.35, 0.2, 0] }, head: { turn: [-0.2, -0.1, 0] }, armL: { turn: [-0.55, 0.35, 0], bend: [[0, 0, 0], [0.1, 0, 0], [0, 0, 0]] }, armR: { turn: [-0.45, 0.7, 0.3], bend: [[0, 0, 0], [0.1, 0, 0], [0, 0, 0]] }, ...wings(1.7, 1.6), ...mids(0.9) }),
    w7: lunge(1.25, { chest: { turn: [0.37, 0.2, 0] }, head: { turn: [-0.18, -0.1, 0] }, armL: { turn: [-0.5, 0.35, 0], bend: [[0, 0, 0], [0.1, 0, 0], [0.15, 0, 0]] }, armR: { turn: [-0.4, 0.7, 0.3], bend: [[0, 0, 0], [0.1, 0, 0], [0.15, 0, 0]] }, ...wings(1.3, 1.2), ...mids(0.6) }),
    w9: lunge(0.7, { chest: { turn: [0.2, 0.1, 0] }, head: { turn: [-0.1, 0, 0] }, armL: { turn: [-0.3, 0.2, 0] }, armR: { turn: [-0.2, 0.4, 0.15] }, ...wings(0.8, 0.75), ...mids(0.3) }),

    // ---------------- G4 wide ----------------
    // knockdown: flung back, onto its back, legs in the air (getup = reversed)
    kd0: pl(P(knees(0.25), { body: { turn: [-0.15, 0, 0] }, chest: { turn: [-0.4, -0.15, 0.1] }, head: { turn: [-0.5, -0.1, 0.1] }, armR: { turn: [0.6, -0.2, 0.3] }, armL: { turn: [0.5, 0, -0.3] }, ...wings(1.3, 1.2), ...mids(0.7) }), { extra: [0, 0, -0.02] }),
    kd1: pl(P({ body: { turn: [-0.5, 0, 0] }, legR: { sw: -0.35, bend: kn('R', 0.4) }, legL: { sw: -0.5, bend: kn('L', 0.4) }, chest: { turn: [-0.35, 0, 0.1] }, head: { turn: [-0.35, 0, 0.1] },
      armR: { turn: [0.3, -0.3, 0.4] }, armL: { turn: [0.3, 0, -0.4] }, ...wings(1.7, 1.6), ...mids(0.8) }), { which: 'R', extra: [0, 0.03, -0.06] }),
    kd2: P({ body: { turn: [-0.95, 0, 0], move: [0, 0.12, -0.08] }, legR: { sw: -0.6, bend: kn('R', 0.5) }, legL: { sw: -0.75, bend: kn('L', 0.6) }, chest: { turn: [-0.2, 0, 0.1] }, head: { turn: [-0.25, 0, 0.15] },
      armR: { turn: [0.0, -0.3, 0.5] }, armL: { turn: [0.0, 0, -0.5] }, ...wingsRaw(1.5, 1.4), ...mids(0.9) }),
    kd3: P({ body: { turn: [-1.3, 0, 0], move: [0, 0.13, -0.11] }, legR: { sw: -0.8, bend: kn('R', 0.6) }, legL: { sw: -0.95, bend: kn('L', 0.7) }, chest: { turn: [-0.1, 0, 0.1] }, head: { turn: [-0.15, 0, 0.15] },
      armR: { turn: [-0.3, -0.3, 0.5] }, armL: { turn: [-0.3, 0, -0.5] }, ...wingsRaw(1.45, 1.35), ...mids(1.0) }),
    kdImpact: P({ body: { turn: [-1.5, 0, 0], move: [0, 0.035, -0.12] }, legR: { sw: -0.95, bend: kn('R', 0.9) }, legL: { sw: -1.1, bend: kn('L', 1.0) }, chest: { turn: [0.05, 0, 0.05], squash: 0.9 }, head: { turn: [0.1, 0, 0.2] },
      armR: { turn: [-0.9, -0.2, 0.6] }, armL: { turn: [-0.9, 0, -0.6] }, ...wingsRaw(1.3, 1.25), ...mids(1.1) }),
    kdBounce: P({ body: { turn: [-1.42, 0, 0], move: [0, 0.06, -0.12] }, legR: { sw: -1.2, bend: kn('R', 0.6) }, legL: { sw: -1.3, bend: kn('L', 0.7) }, chest: { turn: [-0.05, 0, 0.05] }, head: { turn: [-0.1, 0, 0.2] },
      armR: { turn: [-1.2, -0.2, 0.7] }, armL: { turn: [-1.2, 0, -0.7] }, ...wingsRaw(1.6, 1.5), ...mids(1.2) }),
    kdLie: P({ body: { turn: [-1.52, 0, 0], move: [0, 0.03, -0.12] }, legR: { sw: -1.0, bend: kn('R', 1.1) }, legL: { sw: -1.15, bend: kn('L', 1.2) }, chest: { turn: [0.08, 0, 0.05] }, head: { turn: [0.15, 0, 0.3] },
      armR: { turn: [-0.8, -0.2, 0.6] }, armL: { turn: [-0.8, 0, -0.6] }, ...wingsRaw(1.3, 1.25), ...mids(1.3) }),
    kdLie2: P({ body: { turn: [-1.52, 0, 0], move: [0, 0.03, -0.12] }, legR: { sw: -0.95, bend: kn('R', 1.15) }, legL: { sw: -1.1, bend: kn('L', 1.25) }, chest: { turn: [0.08, 0, 0.05] }, head: { turn: [0.15, 0, 0.32] },
      armR: { turn: [-0.75, -0.2, 0.6] }, armL: { turn: [-0.75, 0, -0.6] }, ...wingsRaw(1.25, 1.2), ...mids(1.4) }),

    // horror "The Journey to Yuggoth": rears with wings spread, pincers to its head (buzzing), then reaches for the foe's head
    hr0: pl(P(knees(0.2), { chest: { turn: [-0.2, 0, 0], squash: 1.04 }, head: { turn: [-0.25, 0, 0] }, armR: { turn: [-0.6, 0, -0.4] }, armL: { turn: [-0.6, 0, 0.4] }, ...wings(1.6, 1.5), ...mids(0.5) }), { lift: 0.005 }),
    hr1: pl(P(knees(0.05), { chest: { turn: [-0.3, 0, 0], squash: 1.06 }, head: { turn: [-0.35, 0, 0] }, armR: { turn: [-0.9, 0, -0.5] }, armL: { turn: [-0.9, 0, 0.5] }, ...wings(1.95, 1.85), ...mids(0.8) }), { lift: 0.012 }),
    hrGather: pl(P(knees(0.5), { chest: { turn: [0.2, -0.2, 0], squash: 0.95 }, head: { turn: [0.35, 0.1, 0.1] }, armR: { turn: [-1.3, 0.1, 0], bend: [[0, 0, 0], [-0.5, 0, 0], [0, 0, 0]] }, armL: { turn: [-1.25, -0.3, -0.2], bend: [[0, 0, 0], [-0.5, 0, 0], [0, 0, 0]] }, ...wings(1.3, 1.2), ...mids(0.4) })),
    hrGather2: pl(P(knees(0.55), { chest: { turn: [0.22, -0.22, 0], squash: 0.94 }, head: { turn: [0.38, 0.12, -0.1] }, armR: { turn: [-1.32, 0.1, 0], bend: [[0, 0, 0], [-0.55, 0, 0], [0, 0, 0]] }, armL: { turn: [-1.27, -0.3, -0.2], bend: [[0, 0, 0], [-0.55, 0, 0], [0, 0, 0]] }, ...wings(1.0, 0.9), ...mids(-0.3) })),
    hrSnap: pl(P(knees(0.3), { chest: { turn: [-0.2, 0.1, 0], squash: 1.03 }, head: { turn: [-0.35, -0.1, 0] }, armR: { turn: [-0.5, 0.2, -0.4] }, armL: { turn: [-0.6, 0.1, 0.3] }, ...wings(1.9, 1.8), ...mids(0.8) })),
    hrReach: lunge(1.3, { chest: { turn: [0.38, 0.1, 0] }, head: { turn: [-0.25, -0.05, 0] }, armL: { turn: [-0.5, 0.35, 0], bend: [[0, 0, 0], [0.1, 0, 0], [0, 0, 0]] }, armR: { turn: [-0.4, 0.7, 0.3], bend: [[0, 0, 0], [0.1, 0, 0], [0, 0, 0]] }, ...wings(1.5, 1.4), ...mids(0.9) }),
    hr8: lunge(1.3, { chest: { turn: [0.4, 0.1, 0] }, head: { turn: [-0.22, -0.05, 0] }, armL: { turn: [-0.48, 0.35, 0], bend: [[0, 0, 0], [0.1, 0, 0], [0.2, 0, 0]] }, armR: { turn: [-0.38, 0.7, 0.3], bend: [[0, 0, 0], [0.1, 0, 0], [0.2, 0, 0]] }, ...wings(1.8, 1.7), ...mids(0.7) }),
    hr10: lunge(0.6, { chest: { turn: [0.15, 0.05, 0] }, head: { turn: [-0.1, 0, 0] }, armL: { turn: [-0.3, 0.2, 0] }, armR: { turn: [-0.2, 0.4, 0.15] }, ...wings(0.9, 0.85), ...mids(0.3) }),

    // intro: hovers down from above, touches down, cocks its head, clacks its pincers, settles
    inHoverA: air(0.3, { legR: { bend: kn('R', 0.2), sw: 0.25 }, legL: { bend: kn('L', 0.2), sw: 0.2 }, chest: { turn: [0.05, 0, 0] }, head: { turn: [0.15, 0, 0] }, armR: { turn: [0.2, 0, 0] }, armL: { turn: [0.2, 0, 0] }, ...wings(1.7, 1.6), ...mids(0.6) }),
    inHoverB: air(0.28, { legR: { bend: kn('R', 0.3), sw: 0.15 }, legL: { bend: kn('L', 0.3), sw: 0.1 }, chest: { turn: [0.08, 0, 0] }, head: { turn: [0.12, 0, 0] }, armR: { turn: [0.15, 0, 0] }, armL: { turn: [0.15, 0, 0] }, ...wings(-0.4, -0.45), ...mids(0.9) }),
    inHoverC: air(0.16, { legR: { bend: kn('R', 0.2), sw: 0.2 }, legL: { bend: kn('L', 0.2), sw: 0.15 }, chest: { turn: [0.05, 0, 0] }, head: { turn: [0.1, 0, 0] }, armR: { turn: [0.1, 0, 0] }, armL: { turn: [0.1, 0, 0] }, ...wings(1.6, 1.5), ...mids(0.6) }),
    inHoverD: air(0.1, { legR: { bend: kn('R', 0.25), sw: 0.05 }, legL: { bend: kn('L', 0.25), sw: 0.0 }, chest: { turn: [0.08, 0, 0] }, head: { turn: [0.08, 0, 0] }, ...wings(-0.35, -0.4), ...mids(0.9) }),
    inHoverE: air(0.04, { legR: { bend: kn('R', 0.1), sw: -0.05 }, legL: { bend: kn('L', 0.1), sw: -0.05 }, chest: { turn: [0.03, 0, 0] }, ...wings(1.5, 1.4), ...mids(0.5) }),
    inLand: pl(P(knees(1.0), { chest: { turn: [0.35, 0, 0], squash: 0.9 }, head: { turn: [-0.25, 0, 0] }, armR: { turn: [-0.2, 0, -0.1] }, armL: { turn: [-0.2, 0, 0.1] }, ...wings(0.8, 0.75), ...mids(-0.4) })),
    inTall: pl(P(knees(0.0), { chest: { turn: [-0.12, 0, 0], squash: 1.04 }, head: { turn: [-0.1, -0.2, 0.35] }, armR: { turn: [0.1, 0, 0] }, armL: { turn: [0.1, 0, 0] }, ...wings(0.9, 0.85), ...mids(0.3) }), { lift: 0.004 }),
    inTilt: pl(P(knees(0.05), { chest: { turn: [-0.1, 0, 0], squash: 1.03 }, head: { turn: [-0.05, -0.25, -0.3] }, armR: { turn: [0.05, 0, 0] }, armL: { turn: [0.05, 0, 0] }, ...wings(0.6, 0.55), ...mids(-0.2) })),
    inClackO: pl(P(knees(0.15), { chest: { turn: [-0.05, 0.05, 0] }, head: { turn: [-0.15, -0.1, 0] }, armR: { turn: [-0.75, 0.25, -0.4], bend: [[0, 0, 0], [-0.3, 0, 0], [0, 0, 0]] }, armL: { turn: [-0.75, 0.1, 0.4], bend: [[0, 0, 0], [-0.3, 0, 0], [0, 0, 0]] }, ...wings(1.25, 1.15), ...mids(0.5) })),
    inClackS: pl(P(knees(0.2), { chest: { turn: [0.0, 0.05, 0] }, head: { turn: [-0.1, -0.1, 0] }, armR: { turn: [-0.55, 0.45, 0.1], bend: [[0, 0, 0], [-0.1, 0, 0], [0, 0, 0]] }, armL: { turn: [-0.55, -0.1, -0.1], bend: [[0, 0, 0], [-0.1, 0, 0], [0, 0, 0]] }, ...wings(0.7, 0.6), ...mids(-0.2) })),
  };
  return resolvePoses(poses);
}

function makeClips(poses) {
  const S = 'step';
  // Frame counts per the contract (design/clips/migo.md); a one-shot's last key frame is its frame count - 1.
  const clips = {
    // ---- G1 core ----
    idle: idleClip(20, 'breathe', 'half'),
    walk: { loop: true, keys: [[0, 'walkA'], [2, 'walkPassA'], [4, 'walkB'], [6, 'walkPassB'], [8, 'walkA']] },
    crouch: { keys: [[0, 'crouchDip', S], [1, 'crouch', 'out'], [2, 'crouchLow', S], [3, 'crouch']] },
    jump: { keys: [[0, 'jumpSquat', S], [1, 'jumpStretch', S], [2, 'jumpRise', S], [3, 'jumpPeak', S], [4, 'jumpFall', S], [5, 'jumpReach', S], [6, 'land', S], [7, 'settle']] },
    dash: { keys: [[0, 'dashBack', S], [1, 'dashGo', S], [2, 'dashGlide', S], [3, 'dashGlide2', S], [4, 'dashBrake', S], [5, 'settle']] },
    block: { keys: [[0, 'blockFlinch', S], [1, 'block', S], [2, 'blockHold']] },
    hit: { keys: [[0, 'hit0', S], [1, 'hit1', S], [2, 'hit2', S], [3, 'hit3']] },
    victory: { loop: true, keys: [[0, 'vicA'], [3, 'vicB'], [5, 'vicA'], [8, 'vicB'], [10, 'vicA'], [13, 'vicB'], [15, 'vicA'], [18, 'vicB'], [20, 'vicA']] },

    // ---- G2 normals ----
    '5L': { keys: [[0, 'l0', S], [1, 'l1', S], [2, 'lHit', S], [3, 'l3', S], [4, 'l4']] },
    '5M': { keys: [[0, 'm0', S], [1, 'm1', S], [2, 'm2', S], [3, 'mHit', S], [4, 'm4', S], [5, 'm5', S], [6, 'half']] },
    '5H': { keys: [[0, 'h0', S], [1, 'h1', S], [2, 'h2', S], [3, 'h3', S], [4, 'hHit', S], [5, 'h5', S], [6, 'h6', S], [7, 'h7', S], [8, 'settle']] },
    '5E': { keys: [[0, 'e0', S], [1, 'e1', S], [2, 'e2', S], [3, 'e3', S], [4, 'e4', S], [5, 'eHit', S], [6, 'e6', S], [7, 'e7', S], [8, 'e8', S], [9, 'settle']] },
    '2L': { keys: [[0, 'cl0', S], [1, 'cl1', S], [2, 'clHit', S], [3, 'cl3', S], [4, 'crouch']] },
    '2H': { keys: [[0, 'sw0', S], [1, 'sw1'], [3, 'sw3', S], [4, 'swHit', S], [5, 'sw5', S], [6, 'sw6', S], [7, 'crouchLow', S], [8, 'crouch']] },
    jL: { keys: [[0, 'jl0', S], [1, 'jl1', S], [2, 'jlHit', S], [3, 'jl3', S], [4, 'jl4']] },
    jH: { keys: [[0, 'jh0', S], [1, 'jh1', S], [2, 'jh2', S], [3, 'jhHit', S], [4, 'jh4', S], [5, 'jh5', S], [6, 'jh6']] },
    throw: { keys: [[0, 't0', S], [1, 'tGrab'], [2, 'tGrab', S], [3, 'tPull', S], [4, 'tHoist', S], [5, 'tHigh', S], [6, 'tSwing', S], [7, 'tSlam', S], [8, 'tSet', S], [9, 'settle']] },

    // ---- G3 specials + madness ----
    special1: { keys: [[0, 'c0', S], [1, 'c1', S], [2, 'c2', S], [3, 'c3', S], [4, 'cThrow', S], [5, 'c5', S], [6, 'c5'], [7, 'c7', S], [8, 'settle', S], [9, 'half']] },
    special2: { keys: [[0, 'g0', S], [1, 'g1', S], [2, 'g2', S], [3, 'gDive', S], [4, 'gDive2', S], [5, 'gDive', S], [6, 'gDive3', S], [7, 'gDive', S], [8, 'gUp', S], [9, 'gUp2']] },
    special3: { keys: [[0, 'p0', S], [1, 'p1', S], [2, 'p2', S], [3, 'p3', S], [4, 'pPuff', S], [5, 'p5', S], [6, 'p6', S], [7, 'settle'], [9, 'half']] },
    madness: { keys: [[0, 'w0', S], [1, 'w1', S], [2, 'w2', S], [3, 'w3', S], [4, 'wGather', S], [5, 'wGather2', S], [6, 'wHit', S], [7, 'w7', S], [8, 'w9', S], [9, 'settle', S], [10, 'settle'], [11, 'half']] },

    // ---- G4 wide ----
    knockdown: { keys: [[0, 'kd0', S], [1, 'kd1', S], [2, 'kd2', S], [3, 'kd3', S], [4, 'kdImpact', S], [5, 'kdBounce', S], [6, 'kdImpact', S], [7, 'kdLie', S], [8, 'kdLie2', S], [9, 'kdLie']] },
    horror: { keys: [[0, 'hr0', S], [1, 'hr1', S], [2, 'hrGather', S], [3, 'hrGather2', S], [4, 'hrGather', S], [5, 'hrSnap', S], [6, 'hrReach', S], [7, 'hr8', S], [8, 'hrReach', S], [9, 'hr10', S], [10, 'settle', S], [11, 'half']] },
    intro: { keys: [[0, 'inHoverA', S], [1, 'inHoverB', S], [2, 'inHoverA', S], [3, 'inHoverB', S], [4, 'inHoverC', S], [5, 'inHoverD', S], [6, 'inHoverC', S], [7, 'inHoverE', S], [8, 'inLand', S], [9, 'settle', S],
      [10, 'inTall'], [12, 'inTilt'], [13, 'inTilt', S], [14, 'inClackO', S], [15, 'inClackS', S], [16, 'inClackO', S], [17, 'inClackS', S], [18, 'settle'], [20, 'half'], [21, 'rest']] },
  };
  // calibration poses while keying (empty when delivered)
  const TEST = [
  ];
  TEST.forEach((t, k) => { poses[`zz${k}`] = t; });
  if (TEST.length) clips.zz = { ease: 'step', keys: TEST.map((t, k) => [k, `zz${k}`]) };
  return clips;
}
