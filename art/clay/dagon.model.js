// "Father Dagon, Deep One patriarch, in clay: a lean, stooped slate-blue fish-frog 2.0 m tall, pale cream belly
//  and throat, a coral-pink fin crest from the head down the back to a thick fish tail lying on the floor, long
//  arms hanging to the knees with webbed claws; no wings, no face tentacles. Crouched rushdown brawler, gaping
//  frog mouth, bulging yellow eyes." Clips: rest (fighting stance) + idle breath. Strikers: L right hand (armR),
//  M left hand (armL, far side), H tail, E fin-crest headbutt (crest).
// Rig: the shared biped rig in lib/biped.js (body > chest > head/arms; legs on body; feet on legs), plus tail
// (on body) and crest (on head).
import { clawLeg, floorCut as cut, idleClip, scales, mergePose, kneeBend, plantBody } from './lib/biped.js';

export const meta = { name: 'dagon', reference: '../../design/mockups/dagon.png', light: 'studio', backdrop: 0xeedcc0 };

export function build(kit) {
  const { sd, op, piece, bead, root, onSurface } = kit;
  const SLATE = 0x6a8496, SLATE_D = 0x536d7e, BELLY = 0xe6d8aa, CORAL = 0xea8a88, CLAW = 0xecd49c,
    MOUTH = 0x6e3446, TONGUE = 0xc26a78, EYE = 0xdcb23e;
  const MAT = { detail: 1.7, prints: 1, shine: 0.2, scale: 7, wax: 0.55, tint: 0.85 };
  const FIN = { detail: 1.3, prints: 0.8, shine: 0.25, scale: 9, wax: 0.7, tint: 0.6 };
  const floorCut = (f) => cut(kit, f);
  // A flat fin of spikes in the YZ plane (x = 0): tapered coils from bases to tips, melted into a web and
  // pressed flat to half thickness `half`, with a shallow groove each side of every spike.
  const finOf = (spikes, half, web = 0.022) => {
    let f = null;
    for (const [a, b, ra, rb] of spikes) {
      const c = sd.capsule([0, a[1], a[2]], [0, b[1], b[2]], ra, rb);
      f = f ? op.blend(web, f, c) : c;
    }
    let out = op.scale(f, half / 0.03, 1, 1);
    for (const [a, b] of spikes) for (const s of [-1, 1]) {
      const m = [(a[1] * 0.4 + b[1] * 0.6), (a[2] * 0.4 + b[2] * 0.6)];
      out = op.carve(0.003, out, sd.capsule([s * (half + 0.005), a[1], a[2]], [s * (half + 0.005), m[0], m[1]], 0.007));
    }
    return out;
  };

  // ---- body: the pelvis, pivot at the feet ----
  const body = root.part('body', { turn: [0, -0.6, 0] });   // staged three-quarter: ≈34° toward the sprite camera
  const pelvis = sd.ellipsoid(0, 0.43, -0.05, 0.105, 0.09, 0.095);
  body.add(piece(pelvis, SLATE, { seed: 10, detail: 37, lumps: 0.9, dents: 2, material: MAT }));
  body.attach('Core', [0, 0.52, 0.03]);

  // ---- chest: pivot at the waist; stooped forward ----
  const chest = body.part('chest', { at: [0, 0.48, -0.02] });
  const rib = sd.ellipsoid(0, 0.59, 0.06, 0.115, 0.13, 0.095);
  const neck = sd.ellipsoid(0, 0.68, 0.13, 0.085, 0.07, 0.085);
  let torso = op.blend(0.05, sd.ellipsoid(0, 0.48, -0.02, 0.095, 0.07, 0.085), rib, neck);
  torso = scales(kit, torso, [[0, 0.6, 0.0], [0, 0.66, 0.08]], { n: 22, r: 0.03, seed: 5, keep: (d) => d[2] < 0.3 });
  chest.add(piece(torso, SLATE, { seed: 11, detail: 39, lumps: 0.9, dents: 2, material: MAT }));
  const bellyRegion = sd.ellipsoid(0, 0.56, 0.15, 0.075, 0.18, 0.09);
  chest.add(piece(op.skin(torso, bellyRegion, 0.02), BELLY, { seed: 12, detail: 49, lumps: 0.5, dents: 1, material: MAT }));
  // belly plates: short rolled coils across the cream
  for (let i = 0; i < 4; i++) {
    const y = 0.46 + i * 0.055, c = [0, y, 0.02 + i * 0.018];
    const pts = []; for (let k = -4; k <= 4; k++) pts.push(onSurface(torso, c, [k * 0.1, 0, 1], -0.015));
    chest.add(piece(sd.coil(pts, 0.015), BELLY, { seed: 20 + i, detail: 135, lumps: 0.3, dents: 0, material: MAT }));
  }
  // back crest: coral spikes seated on the spine from the nape down to the pelvis
  const backSpikes = [];
  for (let i = 0; i < 11; i++) {
    const t = i / 10, c = [0, 0.72 - t * 0.28, 0.08 - t * 0.12];
    const base = onSurface(op.union(torso, pelvis), c, [0, 0.25 - t * 0.25, -1], 0.035);
    const len = 0.15 - t * 0.05, lean = 0.6 + t * 0.35;
    backSpikes.push([base, [0, base[1] + Math.cos(lean) * len, base[2] - Math.sin(lean) * len], 0.03, 0.006]);
  }
  chest.add(piece(finOf(backSpikes, 0.015, 0.045), CORAL, { seed: 30, detail: 61, lumps: 0.4, dents: 0, ao: 0.6, material: FIN }));

  // ---- legs: crouched frog legs with webbed, clawed feet (shared biped leg) ----
  for (const s of [-1, 1]) {
    const ankle = [s * 0.165, 0.07, -0.01];
    const { foot } = clawLeg(kit, body, {
      side: s, hip: [s * 0.085, 0.41, -0.05], knee: [s * 0.175, 0.25, 0.10], ankle,
      rThigh: 0.06, rKnee: 0.045, rAnkle: 0.033, footR: [0.055, 0.034, 0.075], toes: 3, toeLen: 0.085,
      heelClaw: false, skin: SLATE, claw: CLAW, mat: MAT, clawMat: FIN, seed: s < 0 ? 40 : 70, detail: 45, footDetail: 55, clawDetail: 105, scaleBumps: 8,
    });
    const fc = [ankle[0] + s * 0.01, 0.034 * 0.75, ankle[2] + 0.075 * 0.45];
    foot.add(piece(floorCut(sd.ellipsoid(fc[0], 0.04, fc[2] + 0.08, 0.065, 0.024, 0.05)), CORAL, { seed: s < 0 ? 46 : 76, detail: 100, floor: 0, lumps: 0.3, dents: 0, ao: 0.6, material: FIN }));
  }

  // ---- arms: bending strikers from the shoulders to big webbed claws at the knees ----
  for (const [name, s, tip] of [['armR', -1, 'Strike_L'], ['armL', 1, 'Strike_M']]) {
    const sh = [s * 0.115, 0.65, 0.10], el = [s * 0.195, 0.49, 0.10], wr = [s * 0.195, 0.34, 0.25];
    const arm = chest.part(name, { at: sh }).bend({ bones: 3 });
    const shoulder = sd.ellipsoid(sh[0] + s * 0.02, sh[1] - 0.015, sh[2] - 0.005, 0.05, 0.055, 0.05);
    const upper = sd.capsule(sh, el, 0.045, 0.034), fore = sd.capsule(el, wr, 0.038, 0.03);
    const palm = sd.ellipsoid(wr[0], wr[1] - 0.045, wr[2] + 0.015, 0.035, 0.06, 0.055);
    let limb = op.blend(0.02, shoulder, upper, fore, palm);
    limb = scales(kit, limb, [el, [sh[0] + s * 0.02, sh[1], sh[2]]], { n: 8, r: 0.028, seed: s < 0 ? 31 : 37 });
    const fingerTips = [];
    for (const a of [-0.55, -0.18, 0.18, 0.55]) {
      const tipP = [wr[0] + s * Math.abs(a) * 0.03, wr[1] - 0.165 + Math.abs(a) * 0.04, wr[2] + 0.045 + Math.sin(a) * 0.1];
      fingerTips.push(tipP);
      limb = op.blend(0.012, limb, sd.capsule([wr[0], wr[1] - 0.065, wr[2] + 0.015 + Math.sin(a) * 0.035], tipP, 0.019, 0.013));
    }
    arm.add(piece(limb, SLATE, { seed: s < 0 ? 51 : 52, detail: 51, lumps: 0.9, material: MAT }));
    // coral webbing between the fingers
    arm.add(piece(sd.ellipsoid(wr[0], wr[1] - 0.13, wr[2] + 0.05, 0.02, 0.04, 0.08), CORAL, { seed: s < 0 ? 53 : 54, detail: 120, lumps: 0.3, dents: 0, ao: 0.6, material: FIN }));
    const claws = fingerTips.map((t) => sd.coil([[t[0], t[1] + 0.01, t[2]], [t[0], t[1] - 0.03, t[2] + 0.018], [t[0], t[1] - 0.062, t[2] + 0.008]], 0.015, 0.004));
    arm.add(piece(op.union(...claws), CLAW, { seed: s < 0 ? 55 : 56, detail: 98, lumps: 0.2, dents: 0, ao: 0.6, material: FIN }));
    arm.attach(tip, [wr[0], wr[1] - 0.22, wr[2] + 0.05]);
    arm.attach(s > 0 ? 'LeftHand' : 'RightHand', [wr[0], wr[1] - 0.07, wr[2] + 0.02]);
  }

  // ---- tail: a thick fish tail lying on the floor behind, a bending striker ----
  const tail = body.part('tail', { at: [0, 0.40, -0.10] }).bend({ bones: 3 });
  const tailPts = [[0, 0.40, -0.10], [0, 0.27, -0.24], [0, 0.145, -0.37], [0, 0.08, -0.49], [0, 0.065, -0.59]];
  let tailClay = sd.coil(tailPts, 0.09, 0.042);
  tailClay = scales(kit, tailClay, [[0, 0.25, -0.26], [0, 0.12, -0.42]], { n: 10, r: 0.03, seed: 61, keep: (d) => d[1] > -0.2 });
  tail.add(piece(floorCut(tailClay), SLATE, { seed: 61, detail: 38, floor: 0, lumps: 1, material: MAT }));
  tail.add(piece(floorCut(op.skin(tailClay, sd.ellipsoid(0, 0.06, -0.36, 0.1, 0.08, 0.3), 0.016)), BELLY, { seed: 62, detail: 42, floor: 0, lumps: 0.5, dents: 0, material: MAT }));
  // the fin carries on along the tail's top and fans out wide at the tip
  const tailSpikes = [];
  for (let i = 0; i < 5; i++) {
    const t = i / 4, p = [0, 0.37 - t * 0.27, -0.17 - t * 0.34];
    tailSpikes.push([[0, p[1] + 0.035, p[2] + 0.03], [0, p[1] + 0.10 - t * 0.02, p[2] - 0.07], 0.028, 0.006]);
  }
  for (const a of [-0.35, 0.05, 0.45, 0.85, 1.2, 1.5]) {
    tailSpikes.push([[0, 0.07, -0.59], [0, 0.07 + Math.cos(a) * 0.17, -0.61 - Math.sin(a) * 0.15], 0.034, 0.008]);
  }
  tail.add(piece(floorCut(finOf(tailSpikes, 0.015, 0.035)), CORAL, { seed: 63, detail: 61, floor: 0, lumps: 0.4, dents: 0, ao: 0.6, material: FIN }));
  tail.attach('Strike_H', [0, 0.16, -0.78]);

  // ---- head: a wide frog head thrust forward, gaping mouth, bulging eyes ----
  const D = [0, -0.02, 0.07], h = (x, y, z) => [x + D[0], y + D[1], z + D[2]], H = (f) => op.move(f, ...D);
  const head = chest.part('head', { at: h(0, 0.72, 0.09), turn: [0.04, -0.1, 0.06] });
  const skull = H(op.blend(0.04, sd.ellipsoid(0, 0.81, 0.14, 0.11, 0.078, 0.12), sd.ellipsoid(0, 0.76, 0.10, 0.105, 0.06, 0.10)));
  const jaw = H(sd.ellipsoid(0, 0.725, 0.145, 0.105, 0.05, 0.12));
  const mouthHole = H(sd.ellipsoid(0, 0.76, 0.255, 0.085, 0.05, 0.08));
  head.add(piece(op.carve(0.012, skull, mouthHole), SLATE, { seed: 71, detail: 48, lumps: 0.5, dents: 0.8, material: MAT }));
  head.add(piece(op.carve(0.012, jaw, mouthHole), BELLY, { seed: 72, detail: 52, lumps: 0.4, dents: 0.5, material: MAT }));
  // the wide lip rim: a cream coil round the mouth
  const lipPts = [];
  for (let k = 0; k <= 18; k++) { const a = (k / 18) * Math.PI * 2; lipPts.push(onSurface(op.union(skull, jaw), h(0, 0.76, 0.14), [Math.cos(a), Math.sin(a) * 0.45, 0.95], -0.004)); }
  head.add(piece(sd.coil(lipPts, 0.013), BELLY, { seed: 73, detail: 95, lumps: 0.3, dents: 0, material: MAT }));
  head.add(piece(H(sd.ellipsoid(0, 0.76, 0.19, 0.08, 0.048, 0.065)), MOUTH, { seed: 74, detail: 58, lumps: 0.2, dents: 0, ao: 0.7, material: FIN }));
  head.add(piece(H(sd.ellipsoid(0, 0.73, 0.215, 0.055, 0.02, 0.05)), TONGUE, { seed: 75, detail: 110, lumps: 0.2, dents: 0, material: FIN }));
  for (const s of [-1, 1]) {
    const mc = h(s * 0.07, 0.855, 0.155), mound = sd.sphere(...mc, 0.038);
    head.add(piece(mound, SLATE, { seed: s < 0 ? 76 : 77, detail: 82, lumps: 0.3, dents: 0, material: MAT }));
    head.add(bead(onSurface(mound, mc, [s * 0.75, 0.2, 0.85], 0.012), 0.028, EYE));
    head.add(piece(H(sd.capsule([s * 0.04, 0.888, 0.17], [s * 0.1, 0.878, 0.165], 0.012, 0.01)), SLATE_D, { seed: s < 0 ? 78 : 79, detail: 140, lumps: 0.2, dents: 0, material: MAT }));
    head.add(piece(H(sd.sphere(s * 0.024, 0.808, 0.255, 0.01)), SLATE_D, { seed: s < 0 ? 80 : 81, detail: 200, lumps: 0.1, dents: 0, material: MAT }));
  }
  head.attach('Head', h(0, 0.89, 0.12));

  // ---- crest: the coral fin crest on top of the head, a bending striker for the headbutt ----
  const crest = head.part('crest', { at: h(0, 0.84, 0.02) }).bend({ bones: 3 });
  const crestBase = [[0.865, 0.18], [0.88, 0.14], [0.885, 0.10], [0.88, 0.06], [0.865, 0.02], [0.84, -0.01], [0.80, -0.035]];
  const crestLen = [0.075, 0.11, 0.14, 0.13, 0.11, 0.095, 0.08];
  const crestSpikes = crestBase.map(([y, z], i) => {
    const lean = -0.1 - i * 0.13, len = crestLen[i];
    return [h(0, y - 0.012, z), h(0, y + Math.cos(lean) * len, z + Math.sin(lean) * len), 0.032, 0.006];
  });
  crest.add(piece(finOf(crestSpikes, 0.015), CORAL, { seed: 82, detail: 70, lumps: 0.4, dents: 0, ao: 0.6, material: FIN }));
  crest.attach('Strike_E', h(0, 0.95, 0.17));

  // ---- poses ----
  // Staging: body is turned -0.6 about y, so the chest's forward (+Z) points at the camera and the screen's right.
  // A strike twists the chest toward profile (+y) and turns the striker toward +X to run along the screen; a body
  // `move` is in world space (+z = screen right). The far (left) arm crosses in front with -z turns. The tail strikes
  // spin the whole body a full turn about y (face to the camera first).
  const GEO = { R: { hip: [-0.085, 0.41, -0.05], ankle: [-0.165, 0.07, -0.01], rAnkle: 0.033 }, L: { hip: [0.085, 0.41, -0.05], ankle: [0.165, 0.07, -0.01], rAnkle: 0.033 } };
  const P = mergePose;
  const plant = (pose, o) => plantBody(GEO, pose, o);
  const knees = (k, f = null) => P(kneeBend('R', k, f), kneeBend('L', k, f));
  const TAU = Math.PI * 2;

  const breathe = {
    chest: { squash: 1.02, turn: [-0.03, 0, 0] },
    head: { turn: [-0.05, 0.02, -0.02] },
    armR: { bend: [0.05, 0, -0.03] }, armL: { bend: [0.05, 0, 0.03] },
    tail: { bend: [0, 0.06, 0] }, crest: { bend: [-0.05, 0, 0] },
  };
  // spin(y, pose, o): the whole body turned y more about its feet (a tail spin), feet kept planted.
  const spin = (y, pose, o = {}) => plant(P(pose, { body: { turn: [0, y, 0] } }), { ...o, turnY: -0.6 + y });
  const lift = (y, pose) => ({ ...pose, body: { ...(pose.body || {}), move: [0, y, 0] } });
  const B0 = [0, 0, 0];
  const arm = (turn, elbow = 0, wrist = 0, sh = 0) => ({ turn, bend: [[sh, 0, 0], [elbow, 0, 0], [wrist, 0, 0]] });
  // the lunge legs (rear foot R planted, front foot L steps out), as Cthulhu's 5E
  const lungeLegs = { legR: { turn: [0.3, 0, 0], bend: [[-0.05, 0, 0], [0.1, 0, 0]] }, footR: { turn: [-0.6, 0, 0] }, legL: { turn: [-0.85, 0, 0], bend: [[-0.35, 0, 0], [0.75, 0, 0]] }, footL: { turn: [0.15, 0, 0] } };
  const stepLegs = { legR: { turn: [0.15, 0, 0], bend: [[-0.15, 0, 0], [0.3, 0, 0]] }, footR: { turn: [-0.25, 0, 0] }, legL: { turn: [-0.6, 0, 0], bend: [[-0.5, 0, 0], [1.0, 0, 0]] }, footL: { turn: [0.2, 0, 0] } };
  const crouchArms = { armR: arm([-1.0, 0.1, 0], -0.3, 0.3), armL: arm([-1.0, 0, 0], -0.3, 0.3) };
  const lowTail = (k = 1, y = 0, tip = -0.12) => ({ bend: [[0.45 * k, y / 3, 0], [0.05 * k, y / 3, 0], [tip * k, y / 3, 0]] });
  const crouchBase = (k = 1.3) => P(knees(k), { chest: { turn: [0.3, 0, 0] }, head: { turn: [-0.28, 0, 0] }, tail: lowTail(), ...crouchArms });

  const poses = {
    breathe,

    // -- walk: stooped frog lope (contact R fwd / pass / contact L fwd / pass), knuckles swinging, tail dragging --
    walkA: plant(P({ legR: { turn: [-0.3, 0, 0] }, footR: { turn: [0.15, 0, 0] }, legL: { turn: [0.3, 0, 0] }, footL: { turn: [-0.3, 0, 0] },
      chest: { turn: [0.06, -0.08, 0.04] }, head: { turn: [-0.04, 0.06, -0.03] }, armR: { turn: [0.25, 0, 0] }, armL: { turn: [-0.3, 0, 0] },
      tail: { bend: [0.03, 0.12, 0] }, crest: { bend: [0.05, 0, 0] } }), { lift: -0.01 }),
    walkPassA: plant(P(kneeBend('L', 0.5), { legL: { turn: [-0.1, 0, 0], bend: [[-0.5, 0, 0], [1.0, 0, 0]] }, footL: { turn: [-0.4, 0, 0] },
      chest: { turn: [0.02, 0, 0] }, armR: { turn: [0.05, 0, 0] }, armL: { turn: [-0.05, 0, 0] }, tail: { bend: [0.08, 0, 0] }, crest: { bend: [-0.05, 0, 0] } }), { which: 'R', lift: 0.015 }),
    walkB: plant(P({ legL: { turn: [-0.3, 0, 0] }, footL: { turn: [0.3, 0, 0] }, legR: { turn: [0.3, 0, 0] }, footR: { turn: [-0.3, 0, 0] },
      chest: { turn: [0.06, 0.08, -0.04] }, head: { turn: [-0.04, -0.06, 0.03] }, armL: { turn: [0.25, 0, 0] }, armR: { turn: [-0.3, 0, 0] },
      tail: { bend: [0.03, -0.12, 0] }, crest: { bend: [0.05, 0, 0] } }), { lift: -0.01 }),
    walkPassB: plant(P({ legR: { turn: [-0.1, 0, 0], bend: [[-0.5, 0, 0], [1.0, 0, 0]] }, footR: { turn: [-0.4, 0, 0] },
      chest: { turn: [0.02, 0, 0] }, armR: { turn: [-0.05, 0, 0] }, armL: { turn: [0.05, 0, 0] }, tail: { bend: [0.08, 0, 0] }, crest: { bend: [-0.05, 0, 0] } }), { which: 'L', lift: 0.015 }),

    // -- crouch: a frog squat, hands down in front --
    crouchDip: plant(P(knees(0.25), { chest: { turn: [0.08, 0, 0] }, tail: { bend: [0.05, 0, 0] } })),
    crouchLow: plant(P(crouchBase(1.45), { chest: { turn: [0.36, 0, 0], squash: 0.94 }, head: { turn: [-0.32, 0, 0] }, crest: { bend: [0.15, 0, 0] } })),
    crouch: plant(crouchBase(1.3)),

    // -- jump (in place; the game moves him) --
    jumpSquat: plant(P(knees(1.1), { chest: { turn: [0.25, 0, 0], squash: 0.92 }, head: { turn: [-0.2, 0, 0] }, armR: arm([-0.9, 0.1, 0], -0.3, 0.3), armL: arm([-0.9, 0, 0], -0.3, 0.3), tail: lowTail(0.85) })),
    jumpStretch: plant(P(knees(-0.15), { legR: { turn: [0.15, 0, 0], bend: [[0.15, 0, 0], [-0.3, 0, 0]] }, legL: { turn: [0.15, 0, 0], bend: [[0.15, 0, 0], [-0.3, 0, 0]] },
      footR: { turn: [0.15, 0, 0] }, footL: { turn: [0.15, 0, 0] }, chest: { turn: [-0.12, 0, 0], squash: 1.08 }, head: { turn: [-0.15, 0, 0] }, crest: { bend: [-0.25, 0, 0] },
      armR: { turn: [-1.6, 0, -0.2] }, armL: { turn: [-1.6, 0, 0.2] }, tail: { bend: [0.15, 0, 0] } }), { lift: 0.045 }),
    jumpRise: { body: { move: [0, 0.08, 0] }, ...knees(0.5), chest: { turn: [0.05, 0, 0] }, crest: { bend: [-0.2, 0, 0] }, armR: { turn: [-0.7, 0, -1.0] }, armL: { turn: [-0.7, 0, 1.0] }, tail: { bend: [0.3, 0, 0] } },
    jumpPeak: { body: { move: [0, 0.1, 0] }, ...knees(0.95), chest: { turn: [0.15, 0, 0] }, head: { turn: [-0.15, 0, 0] }, crest: { bend: [0.05, 0, 0] },
      armR: arm([-0.3, 0, -1.1], -0.4), armL: arm([-0.3, 0, 1.1], -0.4), tail: { bend: [0.45, 0, 0] } },
    jumpFall: { body: { move: [0, 0.07, 0] }, ...knees(0.35), chest: { turn: [0.0, 0, 0] }, head: { turn: [-0.1, 0, 0] }, crest: { bend: [0.2, 0, 0] },
      armR: { turn: [-0.9, 0, -0.5] }, armL: { turn: [-0.9, 0, 0.5] }, tail: { bend: [0.35, 0, 0] } },
    jumpReach: plant(P(knees(0.05), { legR: { turn: [-0.15, 0, 0] }, legL: { turn: [-0.15, 0, 0] }, footR: { turn: [0.25, 0, 0] }, footL: { turn: [0.25, 0, 0] },
      chest: { turn: [-0.05, 0, 0] }, crest: { bend: [0.2, 0, 0] }, armR: { turn: [-0.7, 0, -0.3] }, armL: { turn: [-0.7, 0, 0.3] }, tail: { bend: [0.2, 0, 0] } }), { lift: 0.03 }),
    land: plant(P(knees(1.3), { chest: { turn: [0.38, 0, 0], squash: 0.88 }, head: { turn: [-0.3, 0, 0] }, crest: { bend: [0.25, 0, 0] },
      ...crouchArms, tail: lowTail() })),
    landSettle: plant(P(knees(0.3), { chest: { turn: [0.1, 0, 0], squash: 0.97 }, head: { turn: [-0.08, 0, 0] }, crest: { bend: [0.05, 0, 0] }, tail: { bend: [0.04, 0, 0] } })),

    // -- dash: the swim-dash, a flat forward dive with a breast stroke --
    dashBack: plant(P(knees(0.6), { chest: { turn: [0.1, 0, 0] }, head: { turn: [0.05, 0, 0] }, armR: { turn: [-1.0, 0, -0.3] }, armL: { turn: [-1.0, 0, 0.3] }, tail: { bend: [0.12, 0, 0] } })),
    dashGo: { body: { turn: [0.75, 0, 0], move: [0, 0.09, 0] }, legR: { turn: [0.35, 0, 0] }, legL: { turn: [0.5, 0, 0] }, footR: { turn: [0.5, 0, 0] }, footL: { turn: [0.6, 0, 0] },
      chest: { turn: [0.1, 0, 0] }, head: { turn: [-0.55, 0, 0] }, crest: { bend: [0.35, 0, 0] }, armR: { turn: [0.9, 0, 0.1] }, armL: { turn: [0.9, 0, -0.1] }, tail: { bend: [-0.45, 0, 0] } },
    dashGlide: { body: { turn: [0.72, 0, 0], move: [0, 0.1, 0] }, legR: { turn: [0.45, 0, 0] }, legL: { turn: [0.3, 0, 0] }, footR: { turn: [0.6, 0, 0] }, footL: { turn: [0.5, 0, 0] },
      chest: { turn: [0.12, 0.05, 0] }, head: { turn: [-0.5, 0, 0] }, crest: { bend: [0.3, 0, 0] }, armR: arm([-0.9, 0, -1.2], -0.2), armL: arm([-0.9, 0, 1.2], -0.2), tail: { bend: [-0.4, 0.15, 0] } },
    dashGlide2: { body: { turn: [0.7, 0, 0], move: [0, 0.095, 0] }, legR: { turn: [0.35, 0, 0] }, legL: { turn: [0.5, 0, 0] }, footR: { turn: [0.5, 0, 0] }, footL: { turn: [0.6, 0, 0] },
      chest: { turn: [0.1, -0.05, 0] }, head: { turn: [-0.5, 0, 0] }, crest: { bend: [0.3, 0, 0] }, armR: arm([0.6, 0, -0.5], -0.1), armL: arm([0.6, 0, 0.5], -0.1), tail: { bend: [-0.4, -0.15, 0] } },
    dashBrake: plant(P(knees(0.6), { legL: { turn: [-0.3, 0, 0], bend: [[-0.3, 0, 0], [0.6, 0, 0]] }, footL: { turn: [0.0, 0, 0] },
      chest: { turn: [-0.05, 0, 0], squash: 0.95 }, head: { turn: [0.05, 0, 0] }, crest: { bend: [-0.3, 0, 0] },
      armR: { turn: [-0.5, 0, 0] }, armL: { turn: [-0.5, 0, 0] }, tail: { bend: [0.1, -0.1, 0] } }), { which: 'R' }),

    // -- block: forearms crossed in front of the face, far arm in front --
    blockFlinch: plant(P(knees(0.35), { chest: { turn: [-0.08, -0.1, 0] }, head: { turn: [0.15, 0, 0] }, crest: { bend: [0.2, 0, 0] },
      armR: arm([-1.2, 0.3, 0], -0.9), armL: arm([-1.2, -0.2, -0.4], -0.9), tail: { bend: [0.05, 0.1, 0] } })),
    block: plant(P(knees(0.45), { chest: { turn: [0.05, 0.05, 0] }, head: { turn: [0.2, 0, 0] }, crest: { bend: [0.3, 0, 0] },
      armR: arm([-1.5, 0.4, 0], -1.2), armL: arm([-1.55, -0.2, -0.55], -1.1), tail: { bend: [0.08, 0.15, 0] } })),
    blockHold: plant(P(knees(0.5), { chest: { turn: [0.09, 0.05, 0], squash: 0.98 }, head: { turn: [0.22, 0, 0] }, crest: { bend: [0.32, 0, 0] },
      armR: arm([-1.5, 0.4, 0], -1.25), armL: arm([-1.55, -0.2, -0.55], -1.15), tail: { bend: [0.08, 0.15, 0] } })),

    // -- hit --
    hit0: plant(P(knees(0.2), { chest: { turn: [-0.35, -0.15, 0.08] }, head: { turn: [-0.45, -0.1, 0.1] }, crest: { bend: [-0.4, 0, 0] },
      armR: { turn: [0.5, 0, 0.3] }, armL: { turn: [0.4, 0, -0.4] }, tail: { bend: [0.2, -0.25, 0] } }), { extra: [0, 0, -0.02] }),
    hit1: plant(P(knees(0.3), { chest: { turn: [-0.45, -0.2, 0.1] }, head: { turn: [-0.4, -0.15, 0.12] }, crest: { bend: [-0.25, 0, 0] },
      armR: { turn: [0.6, 0, 0.35] }, armL: { turn: [0.5, 0, -0.45] }, tail: { bend: [0.3, -0.35, 0] } }), { extra: [0, 0, -0.035] }),
    hit2: plant(P(knees(0.3), { chest: { turn: [-0.15, -0.08, 0.04] }, head: { turn: [-0.1, -0.05, 0.05] }, crest: { bend: [0.15, 0, 0] },
      armR: { turn: [0.25, 0, 0.1] }, armL: { turn: [0.2, 0, -0.15] }, tail: { bend: [0.1, 0.1, 0] } }), { extra: [0, 0, -0.015] }),
    hit3: plant(P(knees(0.12), { chest: { turn: [-0.04, 0, 0] }, crest: { bend: [0.05, 0, 0] }, tail: { bend: [0.03, 0.05, 0] } })),

    // -- victory: the patriarch croaks, chest puffed, both webbed hands raised, tail fan swishing --
    vicA: plant(P(knees(-0.05), { chest: { turn: [-0.25, 0.1, 0], squash: 1.05 }, head: { turn: [-0.45, -0.15, 0.05] }, crest: { bend: [-0.35, 0, 0] },
      armR: arm([-1.9, 0, -0.8], -0.5), armL: arm([-1.9, 0, 0.8], -0.5), tail: { bend: [0.3, 0.4, 0] } }), { lift: 0.01 }),
    vicB: plant(P(knees(0.15), { chest: { turn: [-0.1, 0.05, 0], squash: 1.0 }, head: { turn: [-0.2, -0.25, -0.05] }, crest: { bend: [0.0, 0, 0] },
      armR: arm([-1.6, 0, -0.6], -1.0), armL: arm([-1.6, 0, 0.6], -1.0), tail: { bend: [0.3, -0.4, 0] } })),

    // ===== normals =====
    // 5L: near webbed hand jab
    l0: plant(P(knees(0.25), { chest: { turn: [-0.05, -0.15, 0] }, head: { turn: [0, 0.05, 0] }, armR: arm([0.4, 0, 0.1], -0.6) })),
    l1: plant(P(knees(0.25), { chest: { turn: [0.02, 0.1, 0] }, armR: arm([-0.6, 0.2, 0], -0.9) })),
    lHit: plant(P(knees(0.25), { chest: { turn: [0.1, 0.45, 0] }, head: { turn: [0.05, 0.1, 0] }, armR: arm([-1.4, 0.45, 0], 0, 0.15), armL: { turn: [0.2, 0, 0] }, tail: { bend: [0.05, -0.1, 0] } }), { extra: [0, 0, 0.04] }),
    l3: plant(P(knees(0.25), { chest: { turn: [0.08, 0.35, 0] }, head: { turn: [0.03, 0.08, 0] }, armR: arm([-1.1, 0.35, 0], -0.3), armL: { turn: [0.15, 0, 0] } }), { extra: [0, 0, 0.03] }),
    l4: plant(P(knees(0.15), { chest: { turn: [0.03, 0.1, 0] }, armR: arm([-0.4, 0.1, 0], -0.2) }), { extra: [0, 0, 0.01] }),

    // 5M: far webbed hand hooks round in front, claws raking
    m0: plant(P(knees(0.2), { chest: { turn: [-0.05, -0.25, 0] }, armL: arm([0.4, 0, 0.3], -0.5), armR: { turn: [-0.2, 0, 0] }, head: { turn: [0, 0.1, 0] } })),
    m1: plant(P(knees(0.25), { chest: { turn: [-0.08, -0.35, 0] }, armL: arm([0.5, -0.1, 0.5], -0.8, -0.2), armR: { turn: [-0.25, 0, 0] }, head: { turn: [0, 0.15, 0] } })),
    m2: plant(P(knees(0.25), { chest: { turn: [0.1, 0.05, 0] }, armL: arm([-0.7, 0.1, -0.2], -0.6), armR: { turn: [-0.1, 0, 0] } }), { extra: [0, 0, 0.015] }),
    mHit: plant(P(knees(0.3), { body: { turn: [0.1, 0, 0] }, chest: { turn: [0.12, 0.45, 0] }, head: { turn: [0, 0.1, 0] }, armL: arm([-1.35, 0.25, -0.5], 0, 0.2), armR: { turn: [0.3, 0, 0] }, tail: { bend: [0.05, -0.15, 0] } }), { extra: [0, 0, 0.05] }),
    m4: plant(P(knees(0.3), { body: { turn: [0.1, 0, 0] }, chest: { turn: [0.15, 0.5, 0] }, head: { turn: [0.03, 0.12, 0] }, armL: arm([-1.15, 0.35, -0.6], -0.2, 0.2), armR: { turn: [0.3, 0, 0] } }), { extra: [0, 0, 0.04] }),
    m5: plant(P(knees(0.2), { chest: { turn: [0.1, 0.25, 0] }, armL: arm([-0.6, 0.2, -0.3], -0.3), armR: { turn: [0.1, 0, 0] } }), { extra: [0, 0, 0.02] }),

    // 5H: tail spin. Winds up the other way, spins face-first toward the camera, the tail whips round in front at hip height
    h0: spin(0.35, P(knees(0.55), { chest: { turn: [0.2, 0, 0] }, head: { turn: [-0.1, -0.15, 0] }, armR: { turn: [-0.4, 0, 0.2] }, armL: { turn: [-0.4, 0, -0.2] }, tail: { bend: [0.15, -0.35, 0] } })),
    h1: spin(-0.9, P(knees(0.45), { chest: { turn: [0.1, 0, 0] }, head: { turn: [0, -0.2, 0] }, armR: { turn: [-0.6, 0, -0.6] }, armL: { turn: [-0.6, 0, 0.6] }, tail: { bend: [0.3, 0.6, 0] } })),
    h2: spin(-1.7, P(knees(0.4), { chest: { turn: [0.05, 0, 0] }, head: { turn: [0, -0.3, 0] }, armR: { turn: [-0.7, 0, -0.8] }, armL: { turn: [-0.7, 0, 0.8] }, tail: { bend: [0.5, 0.6, 0] } })),
    h3: spin(-2.2, P(knees(0.4), { chest: { turn: [0.05, 0, 0] }, head: { turn: [0, 0.4, 0] }, armR: { turn: [-0.7, 0, -0.8] }, armL: { turn: [-0.7, 0, 0.8] }, tail: { bend: [0.62, 0.35, 0] } })),
    hHit: spin(-2.65, P(knees(0.35), { chest: { turn: [0.0, 0, 0] }, head: { turn: [0, 0.9, 0] }, armR: { turn: [-0.6, 0, -0.7] }, armL: { turn: [-0.6, 0, 0.7] }, tail: { bend: [0.7, 0, 0] } })),
    h5: spin(-3.2, P(knees(0.35), { chest: { turn: [0.0, 0, 0] }, head: { turn: [0, 0.9, 0] }, armR: { turn: [-0.6, 0, -0.7] }, armL: { turn: [-0.6, 0, 0.7] }, tail: { bend: [0.6, -0.4, 0] } })),
    h6: spin(-4.2, P(knees(0.35), { chest: { turn: [0.05, 0, 0] }, head: { turn: [0, 0.3, 0] }, armR: { turn: [-0.5, 0, -0.5] }, armL: { turn: [-0.5, 0, 0.5] }, tail: { bend: [0.3, -0.35, 0] } })),
    h7: spin(-5.3, P(knees(0.3), { chest: { turn: [0.08, 0, 0] }, head: { turn: [0, -0.1, 0] }, armR: { turn: [-0.3, 0, -0.2] }, armL: { turn: [-0.3, 0, 0.2] }, tail: { bend: [0.12, -0.2, 0] } })),
    h8: spin(-TAU, P(knees(0.2), { chest: { turn: [0.06, 0, 0] }, tail: { bend: [0.03, -0.08, 0] } })),

    // 5E: lunging fin-crest headbutt (rear foot R planted, front foot L steps out)
    e0: plant(P(knees(0.3), { chest: { turn: [-0.2, -0.15, 0] }, head: { turn: [-0.3, 0, 0] }, crest: { bend: [-0.2, 0, 0] }, armR: { turn: [0.3, 0, 0.2] }, armL: { turn: [0.3, 0, -0.2] } }), { extra: [0, 0, -0.02] }),
    e1: plant(P(knees(0.45), { chest: { turn: [-0.3, -0.2, 0], squash: 0.97 }, head: { turn: [-0.4, 0, 0] }, crest: { bend: [-0.3, 0, 0] }, armR: { turn: [0.5, 0, 0.25] }, armL: { turn: [0.5, 0, -0.25] }, tail: { bend: [0.1, 0.1, 0] } }), { extra: [0, 0, -0.03] }),
    e2: { body: { turn: [0.1, 0, 0] }, ...stepLegs, chest: { turn: [0.0, 0.2, 0] }, head: { turn: [0.0, 0.05, 0] }, crest: { bend: [0, 0, 0] }, armR: { turn: [0.5, 0, 0.2] }, armL: { turn: [0.5, 0, -0.2] }, tail: { bend: [0.15, 0, 0] } },
    e3: { body: { turn: [0.25, 0, 0], move: [0, -0.005, 0.035] }, ...lungeLegs, chest: { turn: [0.15, 0.35, 0] }, head: { turn: [0.4, 0.05, 0] }, crest: { bend: [0.3, 0, 0] }, armR: { turn: [0.6, 0, 0.25] }, armL: { turn: [0.6, 0, -0.25] }, tail: { bend: [0.2, -0.1, 0] } },
    eHit: { body: { turn: [0.42, 0, 0], move: [0, -0.01, 0.075] }, ...lungeLegs, chest: { turn: [0.12, 0.45, 0] }, head: { turn: [1.05, 0.1, 0] }, crest: { bend: [0.6, 0, 0] }, armR: arm([1.0, 0, 0.3], 0.3), armL: arm([0.9, 0, -0.3], 0.3), tail: { bend: [0.25, -0.15, 0] } },
    e5: { body: { turn: [0.43, 0, 0], move: [0, -0.012, 0.075] }, ...lungeLegs, chest: { turn: [0.14, 0.45, 0] }, head: { turn: [1.08, 0.1, 0] }, crest: { bend: [0.65, 0, 0] }, armR: arm([1.0, 0, 0.3], 0.3), armL: arm([0.9, 0, -0.3], 0.3), tail: { bend: [0.2, -0.2, 0] } },
    e6: { body: { turn: [0.28, 0, 0], move: [0, -0.01, 0.045] }, ...lungeLegs, chest: { turn: [0.2, 0.35, 0] }, head: { turn: [0.5, 0.05, 0] }, crest: { bend: [0.3, 0, 0] }, armR: { turn: [0.4, 0, 0.2] }, armL: { turn: [0.4, 0, -0.2] }, tail: { bend: [0.15, -0.1, 0] } },
    e7: { body: { turn: [0.1, 0, 0], move: [0, 0, 0.01] }, ...stepLegs, chest: { turn: [0.12, 0.15, 0] }, head: { turn: [0.2, 0, 0] }, crest: { bend: [0.1, 0, 0] }, armR: { turn: [0.2, 0, 0.1] }, armL: { turn: [0.2, 0, -0.1] }, tail: { bend: [0.08, 0, 0] } },
    e8: plant(P(knees(0.3), { chest: { turn: [0.08, 0.05, 0] }, head: { turn: [0.05, 0, 0] }, tail: { bend: [0.04, 0, 0] } })),

    // 2L: crouching low claw poke along the floor
    cl0: plant(P(crouchBase(1.3), { chest: { turn: [0.25, -0.1, 0] }, armR: arm([-0.5, 0, 0.1], -1.1) })),
    cl1: plant(P(crouchBase(1.3), { chest: { turn: [0.32, 0.1, 0] }, armR: arm([-0.5, 0.2, 0], -0.7) })),
    clHit: plant(P(crouchBase(1.35), { chest: { turn: [0.42, 0.4, 0] }, head: { turn: [-0.35, 0.1, 0] }, armR: arm([-1.1, 0.45, 0], 0, 0.1) }), { extra: [0, 0, 0.03] }),
    cl3: plant(P(crouchBase(1.3), { chest: { turn: [0.38, 0.3, 0] }, armR: arm([-0.85, 0.3, 0], -0.3) }), { extra: [0, 0, 0.02] }),

    // 2H: crouched tail spin, the tail sweeping along the floor (knockdown)
    sw0: spin(0.3, P(crouchBase(1.35), { head: { turn: [-0.3, -0.15, 0] }, tail: lowTail(1, -0.35) })),
    sw1: spin(-1.0, P(crouchBase(1.35), { head: { turn: [-0.3, -0.2, 0] }, tail: lowTail(1.1, 0.6, 0.06) })),
    sw2: spin(-1.8, P(crouchBase(1.35), { head: { turn: [-0.3, -0.25, 0] }, tail: lowTail(1.1, 0.5, 0.06) })),
    sw3: spin(-2.3, P(crouchBase(1.35), { head: { turn: [-0.3, 0.4, 0] }, tail: lowTail(1.1, 0.3, 0.06) })),
    swHit: spin(-2.75, P(crouchBase(1.4), { head: { turn: [-0.3, 0.9, 0] }, tail: lowTail(1.1, 0, 0.06) })),
    sw5: spin(-3.3, P(crouchBase(1.4), { head: { turn: [-0.3, 0.9, 0] }, tail: lowTail(1.1, -0.4, 0.06) })),
    sw6: spin(-4.4, P(crouchBase(1.35), { head: { turn: [-0.3, 0.3, 0] }, tail: lowTail(1.1, -0.35, 0.06) })),
    sw7: spin(-5.4, P(crouchBase(1.35), { head: { turn: [-0.3, -0.1, 0] }, tail: lowTail(1.1, -0.2, 0.06) })),
    sw8: spin(-TAU, crouchBase(1.3)),

    // jL: air claw swipe, down and forward (overhead)
    jl0: lift(0.1, { ...knees(0.9), chest: { turn: [-0.05, -0.05, 0] }, head: { turn: [-0.15, 0, 0] }, armR: arm([-1.5, 0.2, -0.2], -1.0), armL: { turn: [-0.5, 0, 0.4] }, tail: { bend: [0.4, 0, 0] } }),
    jl1: lift(0.1, { ...knees(0.9), chest: { turn: [-0.12, 0.0, 0] }, head: { turn: [-0.2, 0, 0] }, armR: arm([-1.9, 0.2, -0.2], -1.1), armL: { turn: [-0.5, 0, 0.4] }, tail: { bend: [0.42, 0, 0] } }),
    jlHit: lift(0.1, { ...knees(0.95), chest: { turn: [0.3, 0.4, 0] }, head: { turn: [0.05, 0.1, 0] }, armR: arm([-1.0, 0.45, 0], 0, 0.2), armL: { turn: [-0.3, 0, 0.3] }, tail: { bend: [0.45, -0.1, 0] } }),
    jl3: lift(0.1, { ...knees(0.95), chest: { turn: [0.32, 0.38, 0] }, head: { turn: [0.05, 0.1, 0] }, armR: arm([-0.8, 0.4, 0], -0.1, 0.2), armL: { turn: [-0.3, 0, 0.3] }, tail: { bend: [0.45, -0.1, 0] } }),
    jl4: lift(0.1, { ...knees(0.8), chest: { turn: [0.1, 0.1, 0] }, armR: arm([-0.5, 0.2, 0], -0.3), armL: { turn: [-0.4, 0, 0.3] }, tail: { bend: [0.4, 0, 0] } }),

    // jH: air tail spin, the tail whipping round in front and down
    jh0: lift(0.12, P(knees(0.9), { body: { turn: [0, 0.3, 0] }, chest: { turn: [0.15, 0, 0] }, armR: { turn: [-0.5, 0, 0.2] }, armL: { turn: [-0.5, 0, -0.2] }, tail: { bend: [0.3, -0.35, 0] } })),
    jh1: lift(0.12, P(knees(0.95), { body: { turn: [0, -1.0, 0] }, chest: { turn: [0.1, 0, 0] }, head: { turn: [0, -0.2, 0] }, armR: { turn: [-0.7, 0, -0.7] }, armL: { turn: [-0.7, 0, 0.7] }, tail: { bend: [0.35, 0.6, 0] } })),
    jh2: lift(0.12, P(knees(0.95), { body: { turn: [0, -1.9, 0] }, chest: { turn: [0.05, 0, 0] }, head: { turn: [0, 0.3, 0] }, armR: { turn: [-0.7, 0, -0.8] }, armL: { turn: [-0.7, 0, 0.8] }, tail: { bend: [0.4, 0.45, 0] } })),
    jhHit: lift(0.12, P(knees(1.0), { body: { turn: [0, -2.7, 0] }, chest: { turn: [0.0, 0, 0] }, head: { turn: [0, 0.9, 0] }, armR: { turn: [-0.6, 0, -0.7] }, armL: { turn: [-0.6, 0, 0.7] }, tail: { bend: [-0.05, 0, 0] } })),
    jh4: lift(0.12, P(knees(1.0), { body: { turn: [0, -3.3, 0] }, chest: { turn: [0.0, 0, 0] }, head: { turn: [0, 0.9, 0] }, armR: { turn: [-0.6, 0, -0.7] }, armL: { turn: [-0.6, 0, 0.7] }, tail: { bend: [-0.05, -0.4, 0] } })),
    jh5: lift(0.12, P(knees(0.9), { body: { turn: [0, -4.8, 0] }, chest: { turn: [0.05, 0, 0] }, head: { turn: [0, 0.1, 0] }, armR: { turn: [-0.5, 0, -0.4] }, armL: { turn: [-0.5, 0, 0.4] }, tail: { bend: [0.35, -0.2, 0] } })),
    jh6: lift(0.1, P(knees(0.8), { body: { turn: [0, -TAU, 0] }, chest: { turn: [0.08, 0, 0] }, armR: { turn: [-0.5, 0, -0.2] }, armL: { turn: [-0.5, 0, 0.2] }, tail: { bend: [0.4, 0, 0] } })),

    // throw: near hand seizes, hoists the foe to face height, crest headbutt, hurls
    t0: plant(P(knees(0.3), { chest: { turn: [0.08, 0.3, 0] }, armR: arm([-0.9, 0.35, 0], -0.4, -0.3), armL: arm([-0.6, 0, -0.3], -0.3) })),
    t1: plant(P(knees(0.32), { chest: { turn: [0.15, 0.4, 0] }, head: { turn: [0.05, 0.05, 0] }, armR: arm([-1.35, 0.45, 0], 0, -0.4), armL: arm([-1.0, 0.1, -0.4], -0.3) }), { extra: [0, 0, 0.02] }),
    tGrab: plant(P(knees(0.35), { chest: { turn: [0.2, 0.45, 0] }, head: { turn: [0.05, 0.1, 0] }, armR: arm([-1.5, 0.45, 0], 0, 0.45), armL: arm([-1.25, 0.1, -0.5], 0, 0.3) }), { extra: [0, 0, 0.03] }),
    tLift: plant(P(knees(0.4), { chest: { turn: [-0.05, 0.35, 0] }, head: { turn: [-0.1, 0.1, 0] }, armR: arm([-1.7, 0.45, 0], -0.6, 0.4), armL: arm([-1.45, 0.1, -0.5], -0.6, 0.3) })),
    tRear: plant(P(knees(0.35), { chest: { turn: [-0.25, 0.3, 0], squash: 1.04 }, head: { turn: [-0.5, 0.05, 0] }, crest: { bend: [-0.35, 0, 0] }, armR: arm([-1.65, 0.45, 0], -1.0, 0.4), armL: arm([-1.4, 0.1, -0.5], -0.9, 0.3) }), { lift: 0.01 }),
    tButt: plant(P(knees(0.45), { body: { turn: [0.12, 0, 0] }, chest: { turn: [0.3, 0.4, 0] }, head: { turn: [0.7, 0.1, 0] }, crest: { bend: [0.5, 0, 0] }, armR: arm([-1.75, 0.45, 0], -0.9, 0.4), armL: arm([-1.45, 0.1, -0.5], -0.8, 0.3) }), { extra: [0, 0, 0.03] }),
    tHurl: plant(P(knees(0.4), { chest: { turn: [0.2, 0.5, 0] }, head: { turn: [0.1, 0.1, 0] }, armR: arm([-1.6, 0.5, 0], 0, -0.4), armL: arm([-1.4, 0.1, -0.5], 0, -0.3), tail: { bend: [0.1, -0.2, 0] } }), { extra: [0, 0, 0.05] }),
    tFollow: plant(P(knees(0.4), { chest: { turn: [0.25, 0.45, 0] }, head: { turn: [0.1, 0.1, 0] }, armR: arm([-1.2, 0.5, 0], -0.1, -0.2), armL: arm([-1.0, 0.1, -0.4], -0.1), tail: { bend: [0.1, -0.15, 0] } }), { extra: [0, 0, 0.04] }),
    t8: plant(P(knees(0.4), { chest: { turn: [0.15, 0.2, 0] }, armR: arm([-0.5, 0.2, 0], -0.2), armL: arm([-0.5, 0, -0.2], -0.2) }), { extra: [0, 0, 0.02] }),

    // ===== specials =====
    // Innsmouth Surge: crouches, the clay wave rises under him, he rides its crest with the near fist driven forward
    s0: plant(P(knees(0.7), { chest: { turn: [0.3, -0.2, 0] }, head: { turn: [-0.2, 0, 0] }, armR: arm([0.5, 0, 0.1], -0.3), armL: arm([0.4, 0, -0.1], -0.3), tail: lowTail(0.6) })),
    s1: plant(P(knees(0.8), { chest: { turn: [0.35, -0.25, 0], squash: 0.95 }, head: { turn: [-0.3, 0, 0] }, armR: arm([0.7, 0, 0.1], -0.7), armL: arm([0.6, 0, 0], -0.3), tail: lowTail(0.8, 0.1) })),
    s2: plant(P(knees(0.8), { chest: { turn: [0.25, 0.1, 0] }, head: { turn: [-0.2, 0.05, 0] }, armR: arm([0.6, 0, 0.1], -0.9), armL: arm([-0.6, 0, -0.4], -0.2), tail: { bend: [0.4, 0.2, 0] } }), { lift: 0.05 }),
    sHit: plant(P(knees(0.75), { body: { turn: [0.15, 0, 0] }, chest: { turn: [0.3, 0.45, 0] }, head: { turn: [-0.1, 0.1, 0] }, armR: arm([-1.55, 0.45, 0], 0, 0.1), armL: arm([0.4, 0, 0.2], -0.2), tail: { bend: [0.45, -0.2, 0] } }), { lift: 0.06, extra: [0, 0, 0.03] }),
    s4: plant(P(knees(0.8), { body: { turn: [0.15, 0, 0] }, chest: { turn: [0.32, 0.45, 0] }, head: { turn: [-0.12, 0.1, 0] }, armR: arm([-1.5, 0.45, 0], -0.05, 0.1), armL: arm([0.45, 0, 0.25], -0.2), tail: { bend: [0.45, 0.2, 0] } }), { lift: 0.07, extra: [0, 0, 0.03] }),
    s5: plant(P(knees(0.72), { body: { turn: [0.14, 0, 0] }, chest: { turn: [0.29, 0.45, 0] }, head: { turn: [-0.08, 0.1, 0] }, armR: arm([-1.55, 0.45, 0], 0, 0.1), armL: arm([0.4, 0, 0.15], -0.2), tail: { bend: [0.4, -0.2, 0] } }), { lift: 0.055, extra: [0, 0, 0.03] }),
    s8: plant(P(knees(0.95), { chest: { turn: [0.35, 0.2, 0], squash: 0.9 }, head: { turn: [-0.25, 0.05, 0] }, ...crouchArms, tail: lowTail() })),

    // Esoteric Order: hands raised (the patriarch's call), drops, both palms slap the floor: three Deep One heads pop
    o0: plant(P(knees(0.15), { chest: { turn: [-0.2, 0, 0], squash: 1.04 }, head: { turn: [-0.4, 0, 0] }, crest: { bend: [-0.2, 0, 0] }, armR: arm([-2.0, 0, -0.6], -0.4), armL: arm([-2.0, 0, 0.6], -0.4), tail: { bend: [0.2, 0, 0] } })),
    o1: plant(P(knees(0.0), { chest: { turn: [-0.28, 0, 0], squash: 1.06 }, head: { turn: [-0.5, 0, 0] }, crest: { bend: [-0.35, 0, 0] }, armR: arm([-2.4, 0, -0.6], -0.3), armL: arm([-2.4, 0, 0.6], -0.3), tail: { bend: [0.3, 0, 0] } }), { lift: 0.01 }),
    o2: plant(P(knees(0.9), { chest: { turn: [0.3, 0.1, 0] }, head: { turn: [-0.15, 0, 0] }, armR: arm([-1.3, 0.2, -0.2], -0.3), armL: arm([-1.3, 0, 0.2], -0.3), tail: { bend: [0.2, 0, 0] } })),
    o3: plant(P(knees(1.0), { chest: { turn: [0.5, 0.15, 0], squash: 0.92 }, head: { turn: [-0.4, 0.05, 0] }, armR: arm([-1.6, 0.2, -0.1], -0.3), armL: arm([-1.6, 0.1, 0.1], -0.3), tail: lowTail() })),
    oSlap: plant(P(knees(1.1), { chest: { turn: [0.7, 0.2, 0], squash: 0.9 }, head: { turn: [-0.6, 0.1, 0] }, crest: { bend: [0.2, 0, 0] }, armR: arm([-1.6, 0.2, 0], 0, 0.4), armL: arm([-1.6, 0.1, -0.2], 0, 0.4), tail: lowTail() })),
    o5: plant(P(knees(1.1), { chest: { turn: [0.68, 0.2, 0], squash: 0.92 }, head: { turn: [-0.62, 0.1, 0] }, crest: { bend: [0.15, 0, 0] }, armR: arm([-1.6, 0.2, 0], 0, 0.4), armL: arm([-1.6, 0.1, -0.2], 0, 0.4), tail: lowTail() })),
    o6: plant(P(knees(0.8), { chest: { turn: [0.4, 0.1, 0] }, head: { turn: [-0.3, 0.05, 0] }, armR: arm([-1.0, 0.1, 0], -0.3), armL: arm([-1.0, 0, 0], -0.3), tail: lowTail() })),
    o7: plant(P(knees(0.5), { chest: { turn: [0.15, 0.05, 0] }, head: { turn: [-0.1, 0, 0] }, armR: arm([-0.3, 0, 0], -0.2), armL: arm([-0.3, 0, 0], -0.2), tail: { bend: [0.08, 0, 0] } })),

    // Shoal Slap: right, left (in front), right: a fish flies from each slap
    f0: plant(P(knees(0.3), { chest: { turn: [-0.05, -0.3, 0] }, armR: arm([0.5, 0, 0.2], -0.6), armL: arm([-0.3, 0, -0.2], -0.2) })),
    f1: plant(P(knees(0.35), { chest: { turn: [-0.08, -0.4, 0] }, head: { turn: [0, 0.1, 0] }, armR: arm([0.7, -0.1, 0.3], -0.9), armL: arm([-0.4, 0, -0.2], -0.2) })),
    fR: plant(P(knees(0.3), { chest: { turn: [0.12, 0.45, 0] }, head: { turn: [0.03, 0.1, 0] }, armR: arm([-1.4, 0.45, 0], 0, -0.4), armL: arm([0.2, 0, 0], -0.4) }), { extra: [0, 0, 0.04] }),
    fL: plant(P(knees(0.3), { chest: { turn: [0.12, 0.3, 0] }, head: { turn: [0.03, 0.05, 0] }, armL: arm([-1.4, 0.25, -0.5], 0, -0.4), armR: arm([0.3, 0, 0.2], -0.6) }), { extra: [0, 0, 0.04] }),
    fR2: plant(P(knees(0.32), { chest: { turn: [0.15, 0.5, 0] }, head: { turn: [0.05, 0.1, 0] }, armR: arm([-1.45, 0.5, 0], 0, -0.4), armL: arm([0.25, 0, 0.1], -0.4) }), { extra: [0, 0, 0.045] }),
    f5: plant(P(knees(0.32), { chest: { turn: [0.16, 0.5, 0] }, head: { turn: [0.05, 0.1, 0] }, armR: arm([-1.4, 0.5, 0], -0.1, -0.3), armL: arm([0.25, 0, 0.1], -0.4) }), { extra: [0, 0, 0.045] }),
    f6: plant(P(knees(0.3), { chest: { turn: [0.08, 0.25, 0] }, armR: arm([-0.8, 0.3, 0], -0.3), armL: arm([0.1, 0, 0], -0.2) }), { extra: [0, 0, 0.02] }),
    f7: plant(P(knees(0.25), { chest: { turn: [0.05, 0.1, 0] }, armR: arm([-0.4, 0.1, 0], -0.2), armL: arm([-0.1, 0, 0], -0.1) }), { extra: [0, 0, 0.01] }),

    // Madness, The Innsmouth Look: rears, arms wide, coils, then lunges face-first, eyes bulging, crest forward
    cd0: plant(P(knees(0.2), { chest: { turn: [-0.2, 0, 0] }, head: { turn: [-0.35, 0, 0] }, crest: { bend: [-0.2, 0, 0] }, armR: { turn: [-0.7, 0, -0.7] }, armL: { turn: [-0.7, 0, 0.7] }, tail: { bend: [0.2, 0, 0] } })),
    cd1: plant(P(knees(-0.05), { chest: { turn: [-0.35, 0, 0], squash: 1.06 }, head: { turn: [-0.55, 0, 0] }, crest: { bend: [-0.35, 0, 0] }, armR: arm([-1.3, 0, -1.0], -0.2), armL: arm([-1.3, 0, 1.0], -0.2), tail: { bend: [0.35, 0.25, 0] } }), { lift: 0.015 }),
    cd2: plant(P(knees(-0.05), { chest: { turn: [-0.38, 0, 0], squash: 1.07 }, head: { turn: [-0.6, 0, 0.04] }, crest: { bend: [-0.4, 0, 0] }, armR: arm([-1.4, 0, -1.05], -0.25), armL: arm([-1.4, 0, 1.05], -0.25), tail: { bend: [0.35, -0.25, 0] } }), { lift: 0.02 }),
    cd4: plant(P(knees(0.6), { chest: { turn: [0.25, -0.1, 0], squash: 0.93 }, head: { turn: [0.05, -0.1, 0] }, crest: { bend: [0.1, 0, 0] }, armR: arm([-0.6, 0.3, 0.2], -1.0), armL: arm([-0.6, -0.2, -0.3], -1.0), tail: { bend: [0.15, 0.1, 0] } }), { extra: [0, 0, -0.03] }),
    cd5: plant(P(knees(0.65), { chest: { turn: [0.3, -0.12, 0], squash: 0.9 }, head: { turn: [0.1, -0.1, 0] }, crest: { bend: [0.15, 0, 0] }, armR: arm([-0.6, 0.3, 0.2], -1.1), armL: arm([-0.6, -0.2, -0.3], -1.1), tail: { bend: [0.15, 0.15, 0] } }), { extra: [0, 0, -0.035] }),
    cdHit: { body: { turn: [0.3, 0, 0], move: [0, -0.01, 0.03] }, ...lungeLegs, chest: { turn: [0.12, 0.45, 0] }, head: { turn: [0.25, 0.15, 0] }, crest: { bend: [0.4, 0, 0] },
      armR: arm([-1.0, 0.3, -0.8], 0, -0.3), armL: arm([-1.0, 0, 0.9], 0, -0.3), tail: { bend: [0.3, -0.2, 0] } },
    cd7: { body: { turn: [0.31, 0, 0], move: [0, -0.012, 0.03] }, ...lungeLegs, chest: { turn: [0.13, 0.45, 0] }, head: { turn: [0.28, 0.12, 0.04] }, crest: { bend: [0.42, 0, 0] },
      armR: arm([-1.05, 0.3, -0.85], 0, -0.3), armL: arm([-1.05, 0, 0.95], 0, -0.3), tail: { bend: [0.3, 0.1, 0] } },
    cd9: plant(P(knees(0.4), { chest: { turn: [0.15, 0.2, 0] }, head: { turn: [0.05, 0.1, 0] }, armR: { turn: [-0.5, 0.1, -0.3] }, armL: { turn: [-0.5, 0, 0.4] }, tail: { bend: [0.1, 0, 0] } }), { extra: [0, 0, 0.02] }),

    // ===== wide =====
    // knockdown: flung back onto his back (falls to the screen's left, about the feet); the tail curls under
    kd0: plant(P(knees(0.2), { chest: { turn: [-0.45, -0.2, 0.1] }, head: { turn: [-0.45, -0.1, 0.1] }, crest: { bend: [-0.4, 0, 0] },
      armR: { turn: [-0.8, 0, -0.5] }, armL: { turn: [-0.8, 0, 0.6] }, tail: { bend: [0.1, -0.2, 0] } }), { extra: [0, 0, -0.02] }),
    kd1: { body: { turn: [-0.45, 0, 0], move: [0, 0.06, -0.04] }, ...knees(0.3), chest: { turn: [-0.3, -0.15, 0.1] }, head: { turn: [-0.3, 0, 0.1] }, crest: { bend: [-0.3, 0, 0] },
      armR: { turn: [-1.2, 0, -0.6] }, armL: { turn: [-1.2, 0, 0.7] }, legR: { turn: [-0.3, 0, 0], bend: [[-0.3, 0, 0], [0.6, 0, 0]] }, legL: { turn: [-0.5, 0, 0], bend: [[-0.3, 0, 0], [0.6, 0, 0]] }, tail: { bend: [0.25, -0.3, 0] } },
    kd2: { body: { turn: [-0.95, 0, 0], move: [0, 0.2, -0.08] }, chest: { turn: [-0.2, -0.1, 0.1] }, head: { turn: [-0.15, 0, 0.1] }, crest: { bend: [-0.2, 0, 0] },
      armR: { turn: [-1.6, 0, -0.5] }, armL: { turn: [-1.6, 0, 0.6] }, legR: { turn: [-0.6, 0, 0], bend: [[-0.4, 0, 0], [0.8, 0, 0]] }, legL: { turn: [-0.8, 0, 0], bend: [[-0.4, 0, 0], [0.8, 0, 0]] },
      footR: { turn: [0.3, 0, 0] }, footL: { turn: [0.3, 0, 0] }, tail: { bend: [0.0, -0.6, 0] } },
    kd3: { body: { turn: [-1.35, 0, 0], move: [0, 0.3, -0.1] }, chest: { turn: [-0.1, -0.05, 0.05] }, head: { turn: [0.0, 0, 0.1] }, crest: { bend: [-0.1, 0, 0] },
      armR: { turn: [-1.4, 0, -0.6] }, armL: { turn: [-1.4, 0, 0.7] }, legR: { turn: [-0.7, 0, 0], bend: [[-0.4, 0, 0], [0.9, 0, 0]] }, legL: { turn: [-0.9, 0, 0], bend: [[-0.4, 0, 0], [0.9, 0, 0]] },
      footR: { turn: [0.3, 0, 0] }, footL: { turn: [0.3, 0, 0] }, tail: { bend: [-0.6, -0.8, 0] } },
    kdImpact: { body: { turn: [-1.55, 0, 0], move: [0, 0.16, -0.12] }, chest: { turn: [-0.45, 0, 0], squash: 0.9 }, head: { turn: [0.15, 0, 0.1] }, crest: { bend: [0.3, 0, 0] },
      armR: { turn: [-0.7, 0, -0.5] }, armL: { turn: [0.3, 0, 1.0] }, legR: { turn: [-0.9, 0, 0], bend: [[-0.3, 0, 0], [0.7, 0, 0]] }, legL: { turn: [-1.1, 0, 0], bend: [[-0.3, 0, 0], [0.7, 0, 0]] },
      footR: { turn: [0.2, 0, 0] }, footL: { turn: [0.2, 0, 0] }, tail: { bend: [-0.7, -1.1, 0] } },
    kdBounce: { body: { turn: [-1.42, 0, 0], move: [0, 0.24, -0.12] }, chest: { turn: [-0.6, 0, 0] }, head: { turn: [-0.1, 0, 0.15] }, crest: { bend: [-0.2, 0, 0] },
      armR: { turn: [0.2, 0, -0.7] }, armL: { turn: [0.2, 0, 0.8] }, legR: { turn: [-0.6, 0, 0], bend: [[-0.4, 0, 0], [0.9, 0, 0]] }, legL: { turn: [-0.8, 0, 0], bend: [[-0.4, 0, 0], [0.9, 0, 0]] },
      footR: { turn: [0.3, 0, 0] }, footL: { turn: [0.3, 0, 0] }, tail: { bend: [-0.6, -1.0, 0] } },
    kdLie: { body: { turn: [-1.55, 0, 0], move: [0, 0.17, -0.12] }, chest: { turn: [-0.55, 0, 0] }, head: { turn: [0.1, 0.1, 0.2] }, crest: { bend: [0.3, 0, 0] },
      armR: { turn: [-0.7, 0, -0.6] }, armL: { turn: [0.4, 0, 1.1] }, legR: { turn: [-0.75, 0, 0], bend: [[-0.5, 0, 0], [1.0, 0, 0]] }, legL: { turn: [-0.95, 0, 0], bend: [[-0.5, 0, 0], [1.0, 0, 0]] },
      footR: { turn: [0.3, 0, 0] }, footL: { turn: [0.3, 0, 0] }, tail: { bend: [-0.7, -1.2, 0] } },

    // horror, Y'ha-nthlei: rears with arms spread, coils, head snaps up, then reaches far with the open far hand
    hr0: plant(P(knees(0.1), { chest: { turn: [-0.3, 0, 0], squash: 1.05 }, head: { turn: [-0.45, 0, 0] }, crest: { bend: [-0.3, 0, 0] },
      armR: arm([-1.5, 0, -0.9], -0.2), armL: arm([-1.5, 0, 1.0], -0.2), tail: { bend: [0.3, 0.3, 0] } }), { lift: 0.01 }),
    hr1: plant(P(knees(0.05), { chest: { turn: [-0.36, 0, 0], squash: 1.07 }, head: { turn: [-0.55, 0, 0] }, crest: { bend: [-0.4, 0, 0] },
      armR: arm([-2.2, 0, -0.7], -0.2), armL: arm([-2.2, 0, 0.8], -0.2), tail: { bend: [0.4, -0.3, 0] } }), { lift: 0.015 }),
    hrGather: plant(P(knees(0.6), { chest: { turn: [0.4, 0.05, 0], squash: 0.93 }, head: { turn: [0.35, 0, 0] }, crest: { bend: [0.2, 0, 0] },
      armR: arm([-1.0, 0.4, 0.2], -1.5), armL: arm([-1.0, -0.2, -0.3], -1.5), tail: { bend: [0.1, 0.5, 0] } })),
    hrGather2: plant(P(knees(0.65), { chest: { turn: [0.45, 0.05, 0], squash: 0.91 }, head: { turn: [0.4, 0, 0.05] }, crest: { bend: [0.25, 0, 0] },
      armR: arm([-1.05, 0.4, 0.2], -1.6), armL: arm([-1.05, -0.2, -0.3], -1.6), tail: { bend: [0.1, 0.55, 0] } })),
    hrSnap: plant(P(knees(0.4), { chest: { turn: [-0.15, 0.15, 0], squash: 1.03 }, head: { turn: [-0.3, 0.2, 0] }, crest: { bend: [-0.3, 0, 0] },
      armR: arm([-0.8, 0.2, -0.6], -0.2), armL: arm([-1.6, 0.1, 0.5], -0.8), tail: { bend: [0.3, 0, 0] } })),
    hrReach: { body: { turn: [0.28, 0, 0], move: [0, -0.01, 0.03] }, ...lungeLegs, chest: { turn: [0.15, 0.45, 0] }, head: { turn: [-0.1, 0.1, 0] }, crest: { bend: [0.2, 0, 0] },
      armL: arm([-1.55, 0.3, -0.5], 0.15, -0.6), armR: { turn: [0.4, 0, 0.3] }, tail: { bend: [0.3, -0.2, 0] } },
    hr8: { body: { turn: [0.3, 0, 0], move: [0, -0.012, 0.03] }, ...lungeLegs, chest: { turn: [0.17, 0.45, 0] }, head: { turn: [-0.08, 0.1, 0] }, crest: { bend: [0.22, 0, 0] },
      armL: arm([-1.5, 0.3, -0.5], 0.15, -0.7), armR: { turn: [0.4, 0, 0.3] }, tail: { bend: [0.3, 0.1, 0] } },
    hr10: plant(P(knees(0.3), { chest: { turn: [0.15, 0.15, 0] }, head: { turn: [0.0, 0.1, 0] }, armL: { turn: [-0.6, 0.1, -0.3] }, armR: { turn: [0.1, 0, 0.1] }, tail: { bend: [0.1, 0, 0] } }), { extra: [0, 0, 0.01] }),

    // intro: surfaces curled low, rises, shakes the water off, croaks with arms spread, settles into the stance
    inCurl: plant(P(knees(1.15), { chest: { turn: [0.65, 0, 0], squash: 0.88 }, head: { turn: [0.35, 0, 0] }, crest: { bend: [0.35, 0, 0] },
      armR: arm([-1.1, 0.3, 0.2], -0.6, 0.3), armL: arm([-1.1, -0.2, -0.3], -0.6, 0.3), tail: lowTail(1, 0.7) })),
    inStir: plant(P(knees(1.1), { chest: { turn: [0.6, 0.02, 0], squash: 0.9 }, head: { turn: [0.3, 0.05, 0] }, crest: { bend: [0.3, 0, 0] },
      armR: arm([-1.1, 0.3, 0.2], -0.6, 0.3), armL: arm([-1.1, -0.2, -0.3], -0.6, 0.3), tail: lowTail(1, 0.6) })),
    inOpen: plant(P(knees(0.8), { chest: { turn: [0.3, 0, 0] }, head: { turn: [0.0, 0, 0] }, crest: { bend: [0.1, 0, 0] },
      armR: { turn: [-0.4, 0, -0.4] }, armL: { turn: [-0.4, 0, 0.5] }, tail: { bend: [0.15, 0.3, 0] } })),
    inShakeA: plant(P(knees(0.35), { chest: { turn: [0.0, 0.15, 0.12] }, head: { turn: [-0.1, 0.5, 0.25] }, crest: { bend: [0, 0.3, 0] },
      armR: { turn: [0.1, 0, 0.3] }, armL: { turn: [0.1, 0, -0.1] }, tail: { bend: [0.3, -0.6, 0] } })),
    inShakeB: plant(P(knees(0.35), { chest: { turn: [0.0, -0.15, -0.12] }, head: { turn: [-0.1, -0.5, -0.25] }, crest: { bend: [0, -0.3, 0] },
      armR: { turn: [0.1, 0, 0.1] }, armL: { turn: [0.1, 0, -0.3] }, tail: { bend: [0.3, 0.6, 0] } })),
    inCroak: plant(P(knees(-0.05), { chest: { turn: [-0.35, 0.05, 0], squash: 1.07 }, head: { turn: [-0.55, 0.05, 0] }, crest: { bend: [-0.35, 0, 0] },
      armR: arm([-1.4, 0, -1.0], -0.2), armL: arm([-1.4, 0, 1.05], -0.2), tail: { bend: [0.35, 0.2, 0] } }), { lift: 0.015 }),
    inCroak2: plant(P(knees(-0.05), { chest: { turn: [-0.33, 0.05, 0], squash: 1.06 }, head: { turn: [-0.5, 0.05, 0.04] }, crest: { bend: [-0.3, 0, 0] },
      armR: arm([-1.35, 0, -1.0], -0.25), armL: arm([-1.35, 0, 1.05], -0.25), tail: { bend: [0.35, -0.2, 0] } }), { lift: 0.015 }),
    inSettle: plant(P(knees(0.3), { chest: { turn: [0.12, 0, 0], squash: 0.97 }, head: { turn: [0.05, 0, 0] }, crest: { bend: [0.1, 0, 0] }, tail: { bend: [0.05, 0, 0] } })),
  };

  // Clips. Keys are [frame, pose, ease]; on twos at 12 fps unless fps says otherwise. Frame counts per the contract
  // (design/clips/dagon.md); a one-shot's last key frame is its frame count - 1.
  const S = 'step';
  const clips = {
    // ---- G1 core ----
    idle: { ...idleClip(20, 'breathe'), fps: 8 },
    walk: { loop: true, keys: [[0, 'walkA'], [2, 'walkPassA'], [4, 'walkB'], [6, 'walkPassB'], [8, 'walkA']] },
    crouch: { keys: [[0, 'crouchDip', S], [1, 'crouch', 'out'], [2, 'crouchLow', S], [3, 'crouch']] },
    jump: { keys: [[0, 'jumpSquat', S], [1, 'jumpStretch', S], [2, 'jumpRise', S], [3, 'jumpPeak', S], [4, 'jumpFall', S], [5, 'jumpReach', S], [6, 'land', S], [7, 'landSettle']] },
    dash: { keys: [[0, 'dashBack', S], [1, 'dashGo', S], [2, 'dashGlide', S], [3, 'dashGlide2', S], [4, 'dashBrake', S], [5, 'landSettle']] },
    block: { keys: [[0, 'blockFlinch', S], [1, 'block', S], [2, 'blockHold']] },
    hit: { keys: [[0, 'hit0', S], [1, 'hit1', S], [2, 'hit2', S], [3, 'hit3']] },
    victory: { loop: true, keys: [[0, 'vicA'], [5, 'vicB'], [10, 'vicA'], [15, 'vicB'], [20, 'vicA']] },

    // ---- G2 normals ----
    '5L': { keys: [[0, 'l0', S], [1, 'l1', S], [2, 'lHit', S], [3, 'l3', S], [4, 'l4']] },
    '5M': { keys: [[0, 'm0', S], [1, 'm1', S], [2, 'm2', S], [3, 'mHit', S], [4, 'm4', S], [5, 'm5', S], [6, 'breathe']] },
    '5H': { keys: [[0, 'h0', S], [1, 'h1', S], [2, 'h2', S], [3, 'h3', S], [4, 'hHit', S], [5, 'h5', S], [6, 'h6', S], [7, 'h7', S], [8, 'h8']] },
    '5E': { keys: [[0, 'e0', S], [1, 'e1', S], [2, 'e2', S], [3, 'e3', S], [4, 'eHit', S], [5, 'e5', S], [6, 'e6', S], [7, 'e7', S], [8, 'e8', S], [9, 'breathe']] },
    '2L': { keys: [[0, 'cl0', S], [1, 'cl1', S], [2, 'clHit', S], [3, 'cl3', S], [4, 'crouch']] },
    '2H': { keys: [[0, 'sw0', S], [1, 'sw1', S], [2, 'sw2', S], [3, 'sw3', S], [4, 'swHit', S], [5, 'sw5', S], [6, 'sw6', S], [7, 'sw7', S], [8, 'sw8']] },
    jL: { keys: [[0, 'jl0', S], [1, 'jl1', S], [2, 'jlHit', S], [3, 'jl3', S], [4, 'jl4']] },
    jH: { keys: [[0, 'jh0', S], [1, 'jh1', S], [2, 'jh2', S], [3, 'jhHit', S], [4, 'jh4', S], [5, 'jh5', S], [6, 'jh6']] },
    throw: { keys: [[0, 't0', S], [1, 't1', S], [2, 'tGrab', S], [3, 'tLift', S], [4, 'tRear', S], [5, 'tButt', S], [6, 'tHurl', S], [7, 'tFollow', S], [8, 't8', S], [9, 'landSettle']] },

    // ---- G3 specials + madness ----
    special1: { keys: [[0, 's0', S], [1, 's1', S], [2, 's2', S], [3, 'sHit', S], [4, 's4', S], [5, 's5', S], [6, 's4', S], [7, 's5', S], [8, 's8', S], [9, 'landSettle']] },
    special2: { keys: [[0, 'o0', S], [1, 'o1', S], [2, 'o2', S], [3, 'o3', S], [4, 'oSlap', S], [5, 'o5', S], [6, 'o6', S], [7, 'o7', S], [8, 'landSettle', S], [9, 'breathe']] },
    special3: { keys: [[0, 'f0', S], [1, 'f1', S], [2, 'fR', S], [3, 'fL', S], [4, 'fR2', S], [5, 'f5', S], [6, 'f6', S], [7, 'f7', S], [8, 'landSettle', S], [9, 'breathe']] },
    madness: { keys: [[0, 'cd0', S], [1, 'cd1', S], [2, 'cd2'], [3, 'cd2', S], [4, 'cd4', S], [5, 'cd5', S], [6, 'cdHit', S], [7, 'cd7', S], [8, 'cd7', S], [9, 'cd9', S], [10, 'landSettle', S], [11, 'breathe']] },

    // ---- G4 wide ----
    knockdown: { keys: [[0, 'kd0', S], [1, 'kd1', S], [2, 'kd2', S], [3, 'kd3', S], [4, 'kdImpact', S], [5, 'kdBounce', S], [6, 'kdImpact', S], [7, 'kdLie'], [9, 'kdLie']] },
    horror: { keys: [[0, 'hr0', S], [1, 'hr1', S], [2, 'hrGather', S], [3, 'hrGather2'], [4, 'hrGather2', S], [5, 'hrSnap', S], [6, 'hrReach', S], [7, 'hr8'], [8, 'hr8', S], [9, 'hr10', S], [10, 'landSettle', S], [11, 'breathe']] },
    intro: { keys: [[0, 'inCurl'], [4, 'inCurl', S], [5, 'inStir', S], [6, 'inCurl', S], [7, 'inStir'], [9, 'inOpen', S], [10, 'inShakeA', S], [11, 'inShakeB', S], [12, 'inShakeA', S], [13, 'inShakeB'], [14, 'inCroak'], [17, 'inCroak2'], [18, 'inOpen'], [20, 'inSettle'], [21, 'rest']] },
  };

  // calibration poses while keying (empty when delivered)
  const TEST = [
  ];
  TEST.forEach((t, k) => { poses[`zz${k}`] = t; });
  if (TEST.length) clips.zz = { keys: TEST.map((t, k) => [k, `zz${k}`, 'step']) };
  return { poses, clips };
}
