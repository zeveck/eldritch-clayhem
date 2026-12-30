// "Nyarlathotep, the Crawling Chaos, as the Black Pharaoh in clay, 2.0 m tall: a tall, slender, faceless figure
//  with a smooth black face under a tall black-and-gold striped nemes headdress, a broad gold collar, a black robe
//  trimmed in gold that opens at the front over thin black legs, long-fingered black hands with gold bracers, a
//  shadow tendril from the back and shadowy tendrils curling from the hem. Three red eyes only when attacking."
// Strikers: L right hand (armR, near side), M left hand (armL,
// far side: swings in front), H leg kick (legR, the near/back leg, under the robe; its robe flap robeR bends with
// it), E shadow tendril from the back (tendril).
// Game staging: body has a rest turn of [0, -0.6, 0] (about 34 degrees toward the sprite camera).
// Rig: the shared biped rig in lib/biped.js (body > chest > head/arms; legs on body; feet on legs), plus:
//   robe   (on body, pivot at the back of the waist, bending): the back half of the skirt, sways.
//   robeR / robeL (on body, pivots at the waist front, bending): the front flaps; bend robeR forward in a kick.
//   eyes   (on head): the three red beads, sculpted EYE_IN INSIDE the face (hidden: faceless). Show them with the
//          pose entry `eyes: { move: [0, 0, EYE_IN] }` (the `eyesOn` pose); leave it out to keep them hidden.
//   tendril (on chest, pivot between the shoulder blades, bending): the E striker.
//   hem    (on root, with the body's staging turn): the shadow tendrils on the floor round the hem; poses copy the
//          body's lifts, tilts and slides onto it, but it stays on the floor in crouches and when he lies down.
// Clips: the 24 fighting clips + walkoff (Horror beat 4), keyed to design/clips/nyarlathotep.md.
import { curlPath, floorCut as cut, idleClip, mergePose, plantBody, slab } from './lib/biped.js';

export const meta = { name: 'nyarlathotep', reference: '../../design/mockups/nyarlathotep.png', light: 'studio', backdrop: 0xeedcc0 };

export function build(kit) {
  const { sd, op, piece, bead, root, onSurface } = kit;
  const ROBE = 0x3a3236, ROBE_D = 0x2c2629, SKIN = 0x25232e, GOLD = 0xe0b45a, GOLD_D = 0xc1913e, SHADOW = 0x3b2c48, EYE = 0xe8352c;
  const MAT = { detail: 1.6, prints: 1, shine: 0.18, scale: 7, wax: 0.5, tint: 0.7 };
  const SKINMAT = { detail: 1.2, prints: 0.6, shine: 0.38, scale: 8, wax: 0.45, tint: 0.5 };
  const GOLDMAT = { detail: 1.1, prints: 0.6, shine: 0.32, scale: 9, wax: 0.6, tint: 0.6 };
  const floorCut = (f) => cut(kit, f);

  // ---- body: the pelvis (hidden in the robe), pivot at the feet, turned toward the sprite camera ----
  const body = root.part('body', { turn: [0, -0.6, 0] });
  body.attach('Core', [0, 0.55, 0.01]);

  // ---- legs: thin black legs, the near (right) leg back, the far (left) leg forward; 3 bones for the kick ----
  const legDefs = [
    { s: -1, hip: [-0.055, 0.48, -0.01], knee: [-0.075, 0.27, 0.0], ankle: [-0.08, 0.075, -0.085] },
    { s: 1, hip: [0.055, 0.48, 0.01], knee: [0.08, 0.275, 0.085], ankle: [0.085, 0.075, 0.05] },
  ];
  for (const { s, hip, knee, ankle } of legDefs) {
    const tag = s < 0 ? 'R' : 'L';
    const leg = body.part(`leg${tag}`, { at: hip }).bend({ bones: 3 });
    leg.add(piece(op.blend(0.02, sd.capsule(hip, knee, 0.042, 0.03), sd.capsule(knee, ankle, 0.03, 0.022)), SKIN, { seed: s < 0 ? 10 : 20, detail: 46, lumps: 0.7, material: SKINMAT }));
    // two gold anklets
    const anklets = [0.1, 0.2].map((t) => {
      const p = ankle.map((v, i) => v + (knee[i] - v) * t);
      return sd.capsule([p[0], p[1] - 0.006, p[2]], [p[0], p[1] + 0.006, p[2]], 0.03);
    });
    leg.add(piece(op.union(...anklets), GOLD, { seed: s < 0 ? 11 : 21, detail: 80, lumps: 0.3, dents: 0.5, material: GOLDMAT }));
    // the foot: long and pointed, toes forward
    const foot = leg.part(`foot${tag}`, { at: ankle });
    const toe = [ankle[0] + s * 0.005, 0.016, ankle[2] + 0.16];
    const footShape = op.blend(0.03,
      sd.ellipsoid(ankle[0], 0.032, ankle[2] + 0.035, 0.036, 0.032, 0.06),
      sd.capsule([ankle[0], 0.035, ankle[2] + 0.06], toe, 0.03, 0.01),
      sd.capsule(ankle, [ankle[0], 0.04, ankle[2] + 0.02], 0.024, 0.03));
    foot.add(piece(floorCut(footShape), SKIN, { seed: s < 0 ? 12 : 22, detail: 52, floor: 0, lumps: 0.6, material: SKINMAT }));
    if (s < 0) foot.attach('Strike_H', [toe[0], toe[1] + 0.01, toe[2] + 0.01]);
  }

  // ---- the skirt: a bell from the waist to the hem, split into a back half and two front flaps ----
  const bell = op.scale(sd.capsule([0, 0.16, 0], [0, 0.53, 0], 0.175, 0.075), 1, 1, 0.82);
  const inner = op.scale(sd.capsule([0, 0.13, 0], [0, 0.50, 0], 0.125, 0.03), 1, 1, 0.82);
  // the hem rises toward the front (z +) so the shins show between the flaps
  const HEM0 = 0.1, HEM_S = 1.25, hemY = (z) => HEM0 + HEM_S * Math.max(z, 0) + 0.02;
  const hemCut = (x, y, z) => (HEM0 + HEM_S * Math.max(z, 0) - y) / Math.hypot(1, HEM_S);
  hemCut.box = [-1, 0, -1, 1, 1.2, 1];
  const skirt = op.intersect(op.carve(0.01, bell, inner), hemCut);
  const skirtBack = op.intersect(op.intersect(bell, hemCut), sd.box(0, 0.4, -0.5 + 0.02, 1, 0.5, 0.5, 0.001));
  const robe = body.part('robe', { at: [0, 0.53, -0.03] }).bend({ bones: 3 });
  robe.add(piece(skirtBack, ROBE, { seed: 30, detail: 29, lumps: 0.7, dents: 0.4, material: MAT }));
  // gold hem: coils seated on the bell just above the cut
  const hemPts = (a0, a1, n) => {
    const pts = [];
    for (let k = 0; k <= n; k++) {
      const a = a0 + (a1 - a0) * (k / n);
      const dir = [Math.sin(a), 0, Math.cos(a)];
      const z0 = Math.cos(a) * 0.14;
      pts.push(onSurface(bell, [0, hemY(z0), 0], dir, 0.004));
    }
    return pts;
  };
  robe.add(piece(sd.coil(hemPts(Math.PI * 0.5, Math.PI * 1.5, 16), 0.02), GOLD, { seed: 31, detail: 105, lumps: 0.3, dents: 0.5, material: GOLDMAT }));

  for (const s of [-1, 1]) {
    const tag = s < 0 ? 'R' : 'L';
    // the flap: the front quarter of the bell on this side, short of the middle (the front opening)
    const flapShape = op.intersect(skirt, sd.box(s * (0.5 + 0.045), 0.4, 0.5 - 0.02, 0.5, 0.5, 0.5, 0.001));
    const flap = body.part(`robe${tag}`, { at: [s * 0.05, 0.53, 0.045] }).bend({ bones: 3 });
    flap.add(piece(flapShape, ROBE, { seed: s < 0 ? 32 : 36, detail: 44, lumps: 0.7, dents: 0.4, material: MAT }));
    // gold trim down the front edge and along the hem
    const edge = [];
    for (let k = 0; k <= 10; k++) {
      const y = 0.5 - k * 0.03;
      if (y > hemY(0.115)) edge.push(onSurface(bell, [s * 0.05, y, 0], [0, 0, 1], 0.003));
    }
    const hem = hemPts(s * 0.32, s * Math.PI * 0.5, 7);
    flap.add(piece(op.union(sd.coil(edge, 0.013), sd.coil(hem, 0.014)), GOLD, { seed: s < 0 ? 33 : 37, detail: 82, lumps: 0.3, dents: 0.5, material: GOLDMAT }));
  }

  // ---- tabard: a narrow black panel with gold plaques, hanging from the belt in the opening ----
  const tab = sd.box(0, 0.36, 0.062, 0.032, 0.16, 0.028, 0.012);
  body.add(piece(tab, ROBE_D, { seed: 40, detail: 80, lumps: 0.5, material: MAT }));
  const plaques = [0.44, 0.37, 0.3].map((y) => sd.box(0, y, 0.09, 0.016, 0.016, 0.016, 0.006));
  body.add(piece(op.union(...plaques), GOLD, { seed: 41, detail: 130, lumps: 0.2, dents: 0.3, material: GOLDMAT }));

  // ---- hem tendrils: shadows curling out on the floor from under the robe ----
  const hemTendrils = [];
  for (const [a, len] of [[2.3, 0.26], [-2.5, 0.3], [3.05, 0.22], [-1.6, 0.2], [1.55, 0.18]]) {
    const dir = [Math.sin(a), 0, Math.cos(a)];
    const base = [dir[0] * 0.14, 0.03, dir[2] * 0.12];
    hemTendrils.push(sd.coil(curlPath(base, dir, [0, 1, 0], { len: len * 1.15, k0: 1, k1: 70, n: 16 }), 0.03, 0.009));
  }
  // on their own part (`hem`, a child of root with the body's staging turn) so they stay on the floor when he crouches;
  // poses copy the body's lifts, tilts and slides onto it (see the end of build)
  const hem = root.part('hem', { turn: [0, -0.6, 0] });
  hem.add(piece(floorCut(op.union(...hemTendrils)), SHADOW, { seed: 45, detail: 36, floor: 0, lumps: 0.6, material: MAT }));

  // ---- chest: a slender robed torso, pivot at the waist, leaning a little forward ----
  const chest = body.part('chest', { at: [0, 0.52, 0], turn: [0.06, 0, 0] });
  const torso = op.blend(0.04,
    sd.ellipsoid(0, 0.55, 0, 0.078, 0.07, 0.062),
    sd.ellipsoid(0, 0.66, 0.0, 0.098, 0.1, 0.07),
    sd.ellipsoid(0, 0.735, -0.01, 0.13, 0.045, 0.065));
  chest.add(piece(torso, ROBE, { seed: 50, detail: 31, lumps: 0.8, dents: 0.5, material: MAT }));
  // lapels: gold coils in a V from the shoulders to the belt
  const lapels = [];
  for (const s of [-1, 1]) {
    const pts = [];
    for (let k = 0; k <= 9; k++) { const t = k / 9; pts.push(onSurface(torso, [0, 0.74 - t * 0.19, 0], [s * (0.55 - t * 0.5), 0, 1], 0.003)); }
    lapels.push(sd.coil(pts, 0.015));
  }
  chest.add(piece(op.union(...lapels), GOLD, { seed: 51, detail: 106, lumps: 0.3, dents: 0.4, material: GOLDMAT }));
  // the belt and its round gold boss
  const beltPts = Array.from({ length: 25 }, (_, k) => onSurface(torso, [0, 0.535, 0], [Math.sin(k / 24 * Math.PI * 2), 0, Math.cos(k / 24 * Math.PI * 2)], 0.003));
  chest.add(piece(sd.coil(beltPts, 0.02), GOLD, { seed: 52, detail: 100, lumps: 0.3, dents: 0.4, material: GOLDMAT }));
  const bossC = onSurface(torso, [0, 0.54, 0], [0, 0, 1], -0.012);
  chest.add(piece(sd.ellipsoid(bossC[0], bossC[1], bossC[2], 0.03, 0.03, 0.019), GOLD_D, { seed: 53, detail: 120, lumps: 0.3, dents: 0.2, material: GOLDMAT }));
  // the broad collar (usekh): a flattened disc over the shoulders, gold with a black band
  const collar = sd.ellipsoid(0, 0.758, 0.0, 0.145, 0.034, 0.11);
  chest.add(piece(collar, GOLD, { seed: 54, detail: 62, lumps: 0.4, dents: 0.5, material: GOLDMAT }));
  chest.add(piece(op.skin(collar, op.move(op.scale(sd.torus(0, 0, 0, 0.1, 0.012), 1, 1.6, 0.8), 0, 0.775, 0.0), 0.012), ROBE_D, { seed: 55, detail: 80, lumps: 0.3, dents: 0, material: MAT }));

  // ---- head: a smooth, faceless black face under a tall striped nemes; pivot at the neck ----
  const head = chest.part('head', { at: [0, 0.78, 0.0], turn: [0.02, -0.06, 0.04] });
  const skull = op.blend(0.03, sd.ellipsoid(0, 0.875, 0.015, 0.052, 0.074, 0.06), sd.ellipsoid(0, 0.83, 0.035, 0.032, 0.04, 0.035));
  const neck = sd.capsule([0, 0.77, -0.005], [0, 0.84, 0.005], 0.032);
  head.add(piece(op.blend(0.02, skull, neck), SKIN, { seed: 60, detail: 54, lumps: 0.3, dents: 0.3, material: SKINMAT }));
  // the nemes: a flared Egyptian headcloth. Its solid is the intersection of two outlines: the front view (a
  // trapezoid, close at the crown, flaring out at the temples to the shoulders) and the profile (a flat top over the
  // brow, the cloth falling behind the face and sloping back to a short tail). Two striped lappets fall from its
  // front corners over the collar in front of the shoulders.
  const nemFront = slab([[-0.07, 0.968], [0.07, 0.968], [0.083, 0.91], [0.142, 0.78], [0.14, 0.762], [-0.14, 0.762], [-0.142, 0.78], [-0.083, 0.91]], 1, 0.012);
  const nemSide = slab([[0.083, 0.955], [0.078, 0.91], [0.045, 0.885], [0.028, 0.84], [0.032, 0.762], [-0.1, 0.762], [-0.118, 0.8], [-0.085, 0.93], [-0.05, 0.972]], 1, 0.012);
  const nemes = (x, y, z) => {                                       // a smooth max: rounded cloth edges
    const a = nemFront(x, y, 0), b = nemSide(z, y, 0), h = Math.max(0.03 - Math.abs(a - b), 0) / 0.03;
    return Math.max(a, b) + h * h * 0.03 * 0.25;
  };
  nemes.box = [-0.16, 0.74, -0.14, 0.16, 0.99, 0.1];
  const cap = sd.ellipsoid(0, 0.925, 0.0, 0.074, 0.05, 0.08);      // the crown under the cloth (seats the brow band)
  const lappets = [];
  for (const s of [-1, 1]) {
    const pts = [[s * 0.112, 0.79, 0.022], [s * 0.1, 0.772, 0.068], [s * 0.09, 0.748, 0.096], [s * 0.082, 0.712, 0.082], [s * 0.076, 0.665, 0.07]];
    lappets.push(op.move(op.scale(sd.coil(pts.map((p) => [p[0] - s * 0.09, p[1] - 0.73, p[2] - 0.07]), 0.026, 0.022), 1, 1, 0.5), s * 0.09, 0.73, 0.07));
  }
  const hood = op.blend(0.012, nemes, op.union(...lappets));
  head.add(piece(hood, GOLD, { seed: 61, detail: 62, lumps: 0.4, dents: 0.5, material: GOLDMAT }));
  // black stripes pressed onto the gold: level bands on the panels and lappets, none on the flat top
  const bands = [];
  for (let y = 0.69; y < 0.94; y += 0.04) bands.push(sd.box(0, y, 0, 0.3, 0.0115, 0.3, 0.003));
  head.add(piece(op.skin(hood, op.union(...bands), 0.012), ROBE_D, { seed: 62, detail: 56, lumps: 0.3, dents: 0, material: MAT }));
  // the false beard: a narrow gold plait under the chin
  head.add(piece(sd.capsule([0, 0.8, 0.045], [0, 0.755, 0.06], 0.016, 0.0145), GOLD_D, { seed: 64, detail: 130, lumps: 0.3, dents: 0.2, material: GOLDMAT }));
  // a gold headband over the brow and the rearing cobra (uraeus) on it
  const bandPts = [];
  for (let k = 0; k <= 12; k++) { const a = -1.15 + k * (2.3 / 12); bandPts.push(onSurface(cap, [0, 0.93, 0], [Math.sin(a), -0.12, Math.cos(a)], -0.002)); }
  const browC = onSurface(cap, [0, 0.93, 0], [0, -0.05, 1], -0.004);
  const uraeus = op.blend(0.01,
    sd.coil([browC, [browC[0], browC[1] + 0.02, browC[2] + 0.01], [browC[0], browC[1] + 0.035, browC[2] + 0.006]], 0.01, 0.008),
    sd.ellipsoid(browC[0], browC[1] + 0.038, browC[2] + 0.008, 0.014, 0.011, 0.008));
  head.add(piece(op.union(sd.coil(bandPts, 0.011), uraeus), GOLD_D, { seed: 63, detail: 100, lumps: 0.3, dents: 0.3, material: GOLDMAT }));
  head.attach('Head', [0, 1.005, -0.01]);

  // ---- eyes: three red beads, hidden EYE_IN inside the face; `eyesOn` pushes them out ----
  const EYE_IN = 0.045;
  const eyes = head.part('eyes', { at: [0, 0.875, 0.03] });
  const fc = [0, 0.86, 0.015];
  for (const [dx, dy, r] of [[-0.42, 0.12, 0.0095], [0.42, 0.12, 0.0095], [0, 0.42, 0.0085]]) {
    const p = onSurface(skull, fc, [dx, dy, 1], 0.004);
    eyes.add(bead([p[0], p[1], p[2] - EYE_IN], r, EYE, { eye: false }));
  }

  // ---- arms: long thin arms, robed upper arm, gold bracer, long-fingered black hands (bending strikers) ----
  const armDefs = [
    // right (near): held low and forward, claws open
    { s: -1, name: 'armR', strike: 'Strike_L', hand: 'RightHand', sh: [-0.125, 0.745, 0.0], el: [-0.18, 0.6, -0.02], wr: [-0.17, 0.545, 0.13], up: -1 },
    // left (far): raised in guard, fingers curling upward
    { s: 1, name: 'armL', strike: 'Strike_M', hand: 'LeftHand', sh: [0.125, 0.745, 0.0], el: [0.185, 0.6, 0.0], wr: [0.155, 0.6, 0.15], up: 1 },
  ];
  for (const { s, name, strike, hand, sh, el, wr, up } of armDefs) {
    const arm = chest.part(name, { at: sh }).bend({ bones: 3 });
    const fd = [wr[0] - el[0], wr[1] - el[1], wr[2] - el[2]], fl = Math.hypot(...fd), f = fd.map((v) => v / fl);
    const sleeve = op.blend(0.02, sd.ellipsoid(sh[0] + s * 0.012, sh[1] - 0.005, sh[2], 0.045, 0.05, 0.045), sd.capsule(sh, el, 0.042, 0.035));
    arm.add(piece(sleeve, ROBE, { seed: s < 0 ? 70 : 80, detail: 56, lumps: 0.8, material: MAT }));
    const palmC = wr.map((v, i) => v + f[i] * 0.035);
    const fore = op.blend(0.015, sd.capsule(el, wr, 0.03, 0.022), sd.ellipsoid(palmC[0], palmC[1], palmC[2], 0.022, 0.03, 0.032));
    arm.add(piece(fore, SKIN, { seed: s < 0 ? 71 : 81, detail: 64, lumps: 0.6, material: SKINMAT }));
    // gold bracer with a black band
    const b0 = el.map((v, i) => v + fd[i] * 0.4), b1 = el.map((v, i) => v + fd[i] * 0.8);
    const bracer = sd.capsule(b0, b1, 0.034, 0.03);
    arm.add(piece(bracer, GOLD, { seed: s < 0 ? 72 : 82, detail: 72, lumps: 0.3, dents: 0.5, material: GOLDMAT }));
    const bm = el.map((v, i) => v + fd[i] * 0.6);
    arm.add(piece(op.skin(bracer, sd.sphere(bm[0], bm[1], bm[2], 0.02), 0.011), ROBE_D, { seed: s < 0 ? 73 : 83, detail: 140, lumps: 0.2, dents: 0, material: MAT }));
    // four long fingers and a thumb, curling like claws
    const fingers = [];
    let tipOut = palmC;
    const curl = up < 0 ? [0, -1, 0.15] : [0, 1, 0.1];
    for (const [i, spread, len] of [[0, -0.5, 0.15], [1, -0.17, 0.17], [2, 0.17, 0.165], [3, 0.5, 0.135]]) {
      const base = [palmC[0] + spread * 0.04, palmC[1] + f[1] * 0.025, palmC[2] + f[2] * 0.025];
      const pts = curlPath(base, [f[0] + spread * 0.5, f[1], f[2]], curl, { len, k0: 2, k1: 22, n: 9 });
      fingers.push(sd.coil(pts, 0.0125, 0.0055));
      if (i === 1) tipOut = pts[pts.length - 1];
    }
    const thumbBase = [palmC[0] - s * 0.02, palmC[1], palmC[2] - 0.005];
    fingers.push(sd.coil(curlPath(thumbBase, [-s * 0.8, curl[1] * 0.3, 0.6], curl, { len: 0.08, k0: 2, k1: 20, n: 7 }), 0.012, 0.006));
    arm.add(piece(op.blend(0.008, ...fingers), SKIN, { seed: s < 0 ? 74 : 84, detail: 80, lumps: 0.4, dents: 0.3, material: SKINMAT }));
    arm.attach(strike, tipOut);
    arm.attach(hand, palmC);
  }

  // ---- tendril: a shadow tentacle from between the shoulder blades, arching back and up (E striker) ----
  const tBase = [-0.02, 0.68, -0.055];
  const tendril = chest.part('tendril', { at: tBase }).bend({ bones: 3 });
  const tPts = curlPath(tBase, [-0.15, -0.15, -1], [0, 1, 0.1], { len: 0.7, k0: 1.7, k1: 10, n: 22 });
  tendril.add(piece(sd.coil(tPts, 0.04, 0.009), SHADOW, { seed: 90, detail: 46, lumps: 0.7, material: MAT }));
  tendril.attach('Strike_E', tPts[tPts.length - 1]);


  // ---- poses ----
  // Staging: body is turned -0.6 about y, so a part's forward (+Z) points at the camera and the screen's right. A strike
  // twists the chest toward profile (+y) and turns the striker toward +X to run along the screen; a body `move` and
  // a body x turn are in world space (+z = screen right; +x tilts him forward about the feet). Strike values come from
  // a small forward-kinematics search (the same rig maths as claygen), checked in the side sprites.
  // Leg geometry for plantBody (3-bone legs): keeps the feet on the floor as the knees bend.
  const GEO = { R: { hip: [-0.055, 0.48, -0.01], ankle: [-0.08, 0.075, -0.085], rAnkle: 0.025, bones: 3 }, L: { hip: [0.055, 0.48, 0.01], ankle: [0.085, 0.075, 0.05], rAnkle: 0.025, bones: 3 } };
  const P = mergePose;
  const plant = (pose, o) => plantBody(GEO, pose, o);
  // a knee bend on a 3-bone leg: the thigh forward, the two lower bones back (a rounded knee), the foot turned flat
  const knee = (t, k, f = null) => ({ [`leg${t}`]: { bend: [[-k, 0, 0], [k, 0, 0], [k, 0, 0]] }, [`foot${t}`]: { turn: [f ?? -k, 0, 0] } });
  const knees = (k, f = null) => P(knee('R', k, f), knee('L', k, f));
  const E = { eyes: { move: [0, 0, EYE_IN] } };                      // the three red eyes show
  const t3 = (x, y = 0, z = 0) => ({ turn: [x, y, z] });
  const arm = (tx, ty, tz, b1 = 0, b2 = 0) => ({ turn: [tx, ty, tz], bend: [[0, 0, 0], [b1, 0, 0], [b2, 0, 0]] });
  const tend = (tx, ty, b0, b1, b2) => ({ turn: [tx, ty, 0], bend: [[b0, 0, 0], [b1, 0, 0], [b2, 0, 0]] });
  const leg = (tx, ty, b0, b1, b2) => ({ turn: [tx, ty, 0], bend: [[b0, 0, 0], [b1, 0, 0], [b2, 0, 0]] });
  const drape = (back, r, l = r) => ({ robe: { bend: [back, 0, 0] }, robeR: { bend: [r, 0, -0.02] }, robeL: { bend: [l, 0, 0.02] } });
  // crouched: the front flaps lie over the knees (a stiff forward turn, drooping at the hem) so the hem clears the floor
  const lap = (back, a) => ({ robe: { bend: [back, 0, 0] }, robeR: { turn: [-a, 0, -0.05], bend: [0.35, 0, 0] }, robeL: { turn: [-a, 0, 0.05], bend: [0.35, 0, 0] } });
  // a lunge: the body tilts forward about the feet (world x) and slides; the front foot steps out, the rear leg stretches
  const lunge = (tilt, dz = 0.03) => ({ body: { turn: [tilt, 0, 0], move: [0, -0.01, dz] },
    legL: { turn: [-tilt * 1.4, 0, 0], bend: [[-0.15, 0, 0], [0.15, 0, 0], [0.15, 0, 0]] }, footL: { turn: [tilt * 0.4, 0, 0] },
    legR: { turn: [tilt * 0.2, 0, 0], bend: [[0, 0, 0], [0.05, 0, 0], [0.05, 0, 0]] }, footR: { turn: [-tilt * 1.2, 0, 0] } });

  const breathe = {
    chest: { squash: 1.025, turn: [-0.03, 0, 0] },
    head: { turn: [-0.04, 0.03, -0.02] },
    armR: { bend: [[-0.04, 0, 0], [-0.05, 0, 0], [-0.05, 0, 0]] },
    armL: { bend: [[-0.03, 0, 0], [-0.05, 0, 0], [0.06, 0, 0]] },
    tendril: { bend: [0.08, 0.06, 0] },
    robe: { bend: [-0.03, 0, 0] }, robeR: { bend: [0.02, 0, -0.01] }, robeL: { bend: [0.02, 0, 0.01] },
  };
  const crouchBase = (k = 1.2) => P(knees(k), lap(0.85, 1.15), { chest: { turn: [0.3, 0.05, 0] }, head: t3(-0.2), armR: t3(0.1), armL: t3(0.25), tendril: t3(0.15) });
  const air = (y = 0.1, k = 0.9) => P({ body: { move: [0, y, 0] } }, knees(k), drape(0.4, -0.5));
  const raised = { armR: arm(-2.5, 0.4, -0.2, 0, 0.6) };            // walkoff: the hand up, as if carrying the crossbar

  const poses = {
    breathe, eyesOn: E,

    // -- walk: a gliding stalk (contact L fwd / pass / contact R fwd / pass) --
    walkA: plant(P({ legL: t3(-0.3), footL: t3(0.3), legR: t3(0.25), footR: t3(-0.25), chest: t3(0.04, -0.06, 0.03), head: t3(-0.03, 0.05, -0.02),
      armR: t3(-0.15), armL: t3(0.15), tendril: { bend: [0.1, 0.1, 0] } }, drape(0.08, 0.1, -0.25)), { lift: -0.008 }),
    walkPassA: plant(P({ legR: leg(-0.05, 0, -0.45, 0.45, 0.45), footR: t3(-0.3), chest: t3(0.02), tendril: { bend: [-0.05, 0, 0] } }, drape(0.04, -0.2, 0)), { which: 'L', lift: 0.012 }),
    walkB: plant(P({ legR: t3(-0.35), footR: t3(0.35), legL: t3(0.25), footL: t3(-0.25), chest: t3(0.04, 0.06, -0.03), head: t3(-0.03, -0.05, 0.02),
      armR: t3(0.15), armL: t3(-0.1), tendril: { bend: [0.1, -0.1, 0] } }, drape(0.08, -0.3, 0.1)), { lift: -0.008 }),
    walkPassB: plant(P({ legL: leg(-0.05, 0, -0.45, 0.45, 0.45), footL: t3(-0.3), chest: t3(0.02), tendril: { bend: [-0.05, 0, 0] } }, drape(0.04, 0, -0.2)), { which: 'R', lift: 0.012 }),

    // -- crouch --
    crouchDip: plant(P(knees(0.35), drape(0.1, -0.1), { chest: t3(0.08) })),
    crouch: plant(crouchBase(1.2)),
    crouchLow: plant(P(crouchBase(1.3), { chest: { turn: [0.36, 0.05, 0], squash: 0.95 }, head: t3(-0.26) })),

    // -- jump (in place; the game moves it) --
    jumpSquat: plant(P(knees(0.9), lap(0.5, 0.8), { chest: { turn: [0.25, 0, 0], squash: 0.94 }, head: t3(-0.2), armR: t3(0.4), armL: t3(0.4), tendril: t3(-0.2) })),
    jumpStretch: plant(P({ legR: t3(0.1), legL: t3(0.1), footR: t3(0.5), footL: t3(0.5), chest: { turn: [-0.1, 0, 0], squash: 1.06 }, head: t3(-0.1),
      armR: t3(-0.9, 0, -0.3), armL: t3(-1.0, 0, 0.3), tendril: t3(0.3) }, drape(-0.1, 0.1)), { lift: 0.04 }),
    jumpRise: P(air(0.08, 0.5), drape(0.3, 0.25), { chest: t3(0.05), armR: t3(-0.6), armL: t3(-0.6), tendril: { bend: [0.3, 0, 0] } }),
    jumpPeak: P(air(0.11, 1.1), drape(0.45, -0.6), { chest: t3(0.15), head: t3(-0.12), armR: t3(-0.3, 0, -0.4), armL: t3(-0.3, 0, 0.5), tendril: t3(0.4) }),
    jumpFall: P(air(0.075, 0.5), drape(-0.25, -0.3), { chest: t3(0), armR: t3(-1.1, 0, -0.3), armL: t3(-1.2, 0, 0.3), tendril: t3(-0.2) }),
    jumpReach: plant(P(knees(0.1), { legR: t3(-0.1), legL: t3(-0.1), footR: t3(0.2), footL: t3(0.2), chest: t3(-0.05), armR: t3(-0.8), armL: t3(-0.9) }, drape(-0.15, -0.1)), { lift: 0.03 }),
    land: plant(P(knees(1.1), lap(0.8, 1.05), { chest: { turn: [0.35, 0, 0], squash: 0.88 }, head: t3(-0.28), armR: t3(-0.4, 0, -0.2), armL: t3(-0.4, 0, 0.2), tendril: t3(0.3) })),
    landSettle: plant(P(knees(0.3), { chest: { turn: [0.1, 0, 0], squash: 0.97 }, head: t3(-0.08) })),

    // -- dash: a low forward glide, robe and tendril streaming back --
    dashBack: plant(P(knees(0.35), { chest: t3(-0.15), head: t3(0.08), armR: t3(0.3), armL: t3(0.3), tendril: t3(0.3) })),
    dashGo: plant(P(knees(0.8), drape(0.6, 0.2), { body: t3(0.18), chest: t3(0.3, 0.05), head: t3(-0.3), armR: t3(0.6, 0, -0.1), armL: t3(0.7, 0, 0.1), tendril: { turn: [-0.5, 0, 0], bend: [-0.2, 0, 0] } }), { extra: [0, 0, 0.04] }),
    dashGlide: plant(P(knees(0.7), drape(0.55, 0.15), { body: t3(0.15), chest: t3(0.28, 0.05), head: t3(-0.28), armR: t3(0.55, 0, -0.1), armL: t3(0.6, 0, 0.1), tendril: { turn: [-0.45, 0, 0], bend: [-0.1, 0, 0] } }), { extra: [0, 0, 0.03] }),
    dashBrake: plant(P(knees(0.6), drape(-0.2, -0.4), { legL: leg(-0.3, 0, -0.3, 0.3, 0.3), footL: t3(0), chest: { turn: [-0.08, 0, 0], squash: 0.95 }, armR: t3(-0.4), armL: t3(-0.4), tendril: t3(0.4) }), { which: 'R' }),

    // -- block: forearms crossed before the face, far hand in front; the tendril curls over --
    blockFlinch: plant(P(knees(0.3), { chest: t3(-0.08, -0.1), head: t3(0.15), armR: arm(-0.8, 0, 0.4, -0.9), armL: arm(-0.5, -0.2, -0.6, -0.6), tendril: t3(-0.3) })),
    block: plant(P(knees(0.45), drape(0.1, -0.2), { chest: t3(0.12, 0.1), head: t3(0.18), armR: arm(-1.0, 0, 0.6, -1.2), armL: arm(-0.6, -0.3, -0.9, -0.8), tendril: t3(0.6) })),
    blockHold: plant(P(knees(0.5), drape(0.12, -0.25), { chest: { turn: [0.16, 0.1, 0], squash: 0.98 }, head: t3(0.2), armR: arm(-1.02, 0, 0.62, -1.25), armL: arm(-0.62, -0.3, -0.9, -0.85), tendril: t3(0.65) })),

    // -- hit --
    hit0: plant(P(knees(0.2), drape(-0.2, 0.2), { chest: t3(-0.35, -0.15, 0.08), head: t3(-0.4, -0.1, 0.1), armR: t3(0.5, 0, 0.3), armL: t3(0.6, 0, -0.4), tendril: t3(-0.6) }), { extra: [0, 0, -0.02] }),
    hit1: plant(P(knees(0.3), drape(-0.3, 0.3), { chest: t3(-0.45, -0.2, 0.1), head: t3(-0.35, -0.15, 0.12), armR: t3(0.6, 0, 0.35), armL: t3(0.7, 0, -0.45), tendril: t3(-0.75) }), { extra: [0, 0, -0.035] }),
    hit2: plant(P(knees(0.3), drape(-0.1, 0.1), { chest: t3(-0.15, -0.08, 0.04), head: t3(-0.1, -0.05, 0.05), armR: t3(0.25, 0, 0.1), armL: t3(0.3, 0, -0.15), tendril: t3(-0.3) }), { extra: [0, 0, -0.015] }),
    hit3: plant(P(knees(0.12), { chest: t3(-0.04), tendril: t3(-0.1) })),

    // -- victory: chin up, the near hand raised palm-up, the far hand at the chest, the tendril curling overhead --
    vicA: plant(P(E, { chest: { turn: [-0.15, 0.15, 0], squash: 1.03 }, head: t3(-0.25, 0.1, 0.08), armR: arm(-1.8, 0.3, 0.3, 0, 0.6), armL: arm(-0.2, -0.9, -0.3, -0.4),
      tendril: tend(0.35, 0, 0.2, 0.25, 0.2) }), { lift: 0.005 }),
    vicA2: plant(P(E, { chest: { turn: [-0.12, 0.12, 0], squash: 1.02 }, head: t3(-0.2, 0.15, -0.06), armR: arm(-1.85, 0.3, 0.35, 0, 0.7), armL: arm(-0.2, -0.9, -0.3, -0.45),
      tendril: tend(0.45, 0.15, 0.25, 0.3, 0.25) })),
    vicB: plant(P(E, knees(0.15), { chest: t3(0.15, 0.25), head: t3(0.2, 0.1, -0.05), armR: arm(-1.3, 0.3, 0.2, -0.2, 0.6), armL: arm(-0.15, -0.9, -0.3, -0.5),
      tendril: tend(0.6, -0.15, 0.3, 0.35, 0.3) })),

    // ===== normals (eyes from the first startup frame to the end of the active frames) =====
    // 5L: right-hand claw jab
    l0: P(E, { chest: t3(-0.05, -0.2), head: t3(0, 0.05), armR: arm(0.3, 0.2, 0, -0.7) }),
    l1: plant(P(E, knees(0.15), { chest: t3(0, -0.1), armR: arm(-0.4, 0.3, 0, -1.0) })),
    lHit: P(E, { body: { turn: [0.1, 0, 0], move: [0, 0, 0.04] }, chest: t3(0.15, 0.4), head: t3(0.05, 0.15), armR: arm(-1.05, 0.4, 0), armL: t3(0.25), tendril: t3(0.2) }, drape(-0.1, 0)),
    l3: P({ body: { turn: [0.07, 0, 0], move: [0, 0, 0.025] }, chest: t3(0.12, 0.3), head: t3(0.04, 0.1), armR: arm(-0.85, 0.35, 0, -0.3), armL: t3(0.15), tendril: t3(0.1) }),
    l4: P({ chest: t3(0.05, 0.1), armR: arm(-0.3, 0.15, 0, -0.2) }),

    // 5M: far-hand backhand rake, over the shoulder and across the front at face height
    m0: P(E, { chest: t3(-0.05, -0.25), armL: arm(-1.4, -0.4, 0.2, -0.4), armR: t3(0.15), head: t3(0, -0.05) }),
    m1: plant(P(E, knees(0.15), { chest: t3(-0.1, -0.35), armL: arm(-1.7, -0.5, 0.3, -0.6, 0.2), armR: t3(0.2) })),
    m2: P(E, { chest: t3(0.05, 0.05), armL: arm(-1.2, 0, 0.2, -0.2), armR: t3(0.2) }),
    mHit: P(E, { body: { turn: [0.12, 0, 0], move: [0, 0, 0.04] }, chest: t3(0.15, 0.45), head: t3(0.05, 0.2), armL: arm(-0.6, 0.2, 0.2, 0, 0.3), armR: t3(0.3, 0, 0.1), tendril: t3(0.2) }),
    m4: P({ body: { turn: [0.1, 0, 0], move: [0, 0, 0.03] }, chest: t3(0.18, 0.55), head: t3(0.05, 0.2), armL: arm(-0.35, 0.5, 0.3, 0, 0.4), armR: t3(0.3, 0, 0.1) }),
    m5: P({ body: { turn: [0.03, 0, 0], move: [0, 0, 0.01] }, chest: t3(0.08, 0.2), armL: arm(-0.2, 0.2, 0.1) }),

    // 5H: rear-leg thrust kick under the robe (the near flap swings open with it)
    h0: plant(P(E, knees(0.2), drape(0, -0.1), { chest: t3(-0.05, 0.1), armR: t3(0.2, 0, -0.2), armL: t3(-0.3) })),
    h1: P(E, drape(0.1, -0.6), { body: { move: [0, 0, 0.01] }, legR: leg(-1.2, 0.8, 0, 0.8, 0.6), footR: t3(0.3), chest: t3(-0.12, 0.2), armR: t3(0.4, 0, -0.3), armL: t3(-0.5, 0, 0.2) }),
    h2: P(E, drape(0.15, -0.9), { body: { move: [0, 0, 0.015] }, legR: leg(-1.5, 1.2, 0, 0.8, 0.4), footR: t3(0.6), chest: t3(-0.15, 0.25), armR: t3(0.45, 0, -0.3), armL: t3(-0.55, 0, 0.25) }),
    h3: P(E, drape(0.2, -1.0), { body: { move: [0, 0, 0.025] }, legR: leg(-1.45, 1.3, 0, 0.35, 0.25), footR: t3(1.0), chest: t3(-0.18, 0.28), armR: t3(0.45, 0, -0.3), armL: t3(-0.6, 0, 0.3) }),
    hHit: P(E, drape(0.2, -1.1, -0.2), { body: { move: [0, 0, 0.04] }, chest: t3(-0.2, 0.3), head: t3(0.1, 0.1), legR: leg(-1.5, 1.6, 0, -0.6, 0), footR: t3(1.2), armR: t3(0.4, 0, -0.3), armL: t3(-0.6, 0, 0.3) }),
    h5: P(E, drape(0.2, -1.05, -0.2), { body: { move: [0, 0, 0.04] }, chest: t3(-0.2, 0.3), head: t3(0.1, 0.1), legR: leg(-1.45, 1.6, 0, -0.5, 0), footR: t3(1.15), armR: t3(0.4, 0, -0.3), armL: t3(-0.6, 0, 0.3) }),
    h6: P(drape(0.15, -0.7), { body: { move: [0, 0, 0.025] }, legR: leg(-1.3, 1.0, 0, 0.7, 0.5), footR: t3(0.4), chest: t3(-0.1, 0.2), armR: t3(0.3, 0, -0.2), armL: t3(-0.4, 0, 0.2) }),
    h7: P(drape(0.05, -0.3), { body: { move: [0, 0, 0.01] }, legR: leg(-0.4, 0.3, 0, 0.4, 0.4), footR: t3(-0.2), chest: t3(-0.03, 0.08), armR: t3(0.1), armL: t3(-0.15) }),

    // 5E: the shadow tendril rears behind, whips over the head and lashes down far in front (overhead)
    e0: P(E, { chest: t3(-0.1, -0.15), head: t3(-0.08), tendril: { turn: [-0.5, 0, 0], bend: [0.3, 0, 0] }, armR: t3(0.2), armL: t3(-0.2) }),
    e1: plant(P(E, knees(0.25), { chest: { turn: [-0.18, -0.25, 0], squash: 0.97 }, head: t3(-0.1), tendril: tend(-0.7, 0, 0.2, 0.4, 0.4), armR: t3(0.3, 0, -0.2), armL: t3(-0.3) })),
    e2: P(E, { chest: t3(-0.12, -0.1), tendril: tend(0.6, 0, 0.1, 0.3, 0.5), armR: t3(0.2), armL: t3(-0.3) }),
    e3: P(E, { body: { turn: [0.1, 0, 0], move: [0, 0, 0.015] }, chest: t3(0.05, 0.15), tendril: tend(1.7, -0.2, 0, -0.2, 0), armR: t3(0.2), armL: t3(-0.3, 0, 0.2) }),
    eHit: P(E, lunge(0.25), drape(-0.2, 0), { chest: t3(0.2, 0.3), head: t3(0.1, 0.1), tendril: tend(2.6, -0.4, -0.6, 0, -0.6), armR: t3(0.3, 0, -0.2), armL: t3(-0.3, 0, 0.3) }),
    e5: P(E, lunge(0.25), drape(-0.2, 0), { chest: t3(0.22, 0.3), head: t3(0.12, 0.1), tendril: tend(2.7, -0.4, -0.5, 0.1, -0.4), armR: t3(0.3, 0, -0.2), armL: t3(-0.3, 0, 0.3) }),
    e6: P(lunge(0.15, 0.02), { chest: t3(0.15, 0.2), tendril: tend(2.0, -0.2, 0, 0.2, 0), armR: t3(0.2), armL: t3(-0.2) }),
    e7: P(lunge(0.05, 0.008), { chest: t3(0.06, 0.08), tendril: tend(0.8, 0, 0, 0, 0) }),
    e8: plant(P(knees(0.2), { chest: t3(0.04), tendril: t3(0.2) })),

    // 2L: crouching low claw poke
    cl0: plant(P(E, crouchBase(1.2), { chest: t3(0.3, -0.1), armR: arm(0.4, 0.2, 0, -0.6) })),
    cl1: plant(P(E, crouchBase(1.2), { chest: t3(0.3, 0.05), armR: arm(-0.2, 0.3, 0, -0.8) })),
    clHit: plant(P(E, crouchBase(1.2), { body: t3(0.15), chest: t3(0.3, 0.4), head: t3(-0.1, 0.15), armR: arm(-0.6, 0.3, 0.1) })),
    cl3: plant(P(crouchBase(1.2), { body: t3(0.08), chest: t3(0.3, 0.25), head: t3(-0.15, 0.1), armR: arm(-0.4, 0.25, 0.05, -0.3) })),

    // 2H: crouched, the rear leg sweeps forward along the floor (knockdown)
    sw0: plant(P(E, crouchBase(1.25), { chest: t3(0.35, -0.2), armR: arm(-0.5, 0.2, 0, -0.3), legR: leg(0.1, 0.3, -1.1, 1.1, 1.1), footR: t3(-1.1) }), { which: 'L' }),
    sw1: plant(P(E, crouchBase(1.3), { chest: t3(0.38, -0.25), armR: arm(-0.6, 0.2, 0, -0.2), legR: leg(0.15, 0.3, -1.15, 1.15, 1.15), footR: t3(-1.15) }), { which: 'L' }),
    sw3: plant(P(E, crouchBase(1.3), { chest: t3(0.4, 0.1), armR: arm(-0.6, 0.2, 0, -0.2), legR: leg(-0.65, 1.0, -0.6, 0.15, 0.05), footR: t3(0.7), robeR: { turn: [-1.0, 0, 0], bend: [-0.2, 0, 0] } }), { which: 'L' }),
    swHit: plant(P(E, crouchBase(1.3), { chest: t3(0.4, 0.35), head: t3(-0.15, 0.1), legR: leg(-0.9, 1.3, -0.6, 0, -0.3), footR: t3(1.6), robeR: { turn: [-1.0, 0, 0], bend: [-0.4, 0, 0] }, armR: arm(-0.6, 0.3, 0, -0.2) }), { which: 'L' }),
    sw5: plant(P(E, crouchBase(1.3), { chest: t3(0.4, 0.4), head: t3(-0.15, 0.12), legR: leg(-0.85, 1.3, -0.55, 0, -0.3), footR: t3(1.5), robeR: { turn: [-1.0, 0, 0], bend: [-0.35, 0, 0] }, armR: arm(-0.6, 0.3, 0, -0.2) }), { which: 'L' }),
    sw6: plant(P(crouchBase(1.3), { chest: t3(0.36, 0.2), legR: leg(-0.7, 1.1, -0.55, 0.1, 0), footR: t3(0.9), robeR: { turn: [-1.0, 0, 0], bend: [-0.1, 0, 0] }, armR: arm(-0.3, 0.2, 0, -0.2) }), { which: 'L' }),

    // jL: air claw swipe down and forward (legs tucked)
    jl0: P(E, air(), { chest: t3(-0.1, -0.1), armR: arm(-2.0, 0.2, -0.2, -0.5), armL: t3(-0.3), tendril: t3(0.2) }),
    jl1: P(E, air(), { chest: t3(0.05, 0.1), armR: arm(-1.6, 0.3, 0, -0.3), armL: t3(-0.2), tendril: t3(0.2) }),
    jlHit: P(E, air(0.1, 0.95), { chest: t3(0.25, 0.35), head: t3(0.1, 0.1), armR: arm(-0.4, 0.3, 0.2, 0, -0.3), armL: t3(0.2, 0, 0.1), tendril: t3(0.3) }),
    jl3: P(E, air(0.1, 0.95), { chest: t3(0.28, 0.38), head: t3(0.12, 0.1), armR: arm(-0.3, 0.3, 0.2, 0, -0.2), armL: t3(0.2, 0, 0.1), tendril: t3(0.3) }),
    jl4: P(air(0.1, 0.8), { chest: t3(0.1, 0.1), armR: arm(-0.2, 0.1, 0), tendril: t3(0.2) }),

    // jH: air down-kick (the near leg drives down and forward)
    jh0: P(E, air(0.1, 1.0), { body: { turn: [-0.05, 0, 0] }, chest: t3(0, 0.15), legR: leg(-0.6, 0.5, 0, 1.0, 1.0), footR: t3(-0.4), robeR: { bend: [-0.6, 0, 0] } }),
    jh1: P(E, air(0.1, 1.0), { body: { turn: [-0.08, 0, 0] }, chest: t3(-0.05, 0.2), legR: leg(-0.9, 0.8, 0, 1.2, 1.2), footR: t3(-0.2), robeR: { bend: [-0.8, 0, 0] }, armR: t3(0.3), armL: t3(-0.4) }),
    jh2: P(E, air(0.1, 1.0), { body: { turn: [-0.1, 0, 0] }, chest: t3(0, 0.3), legR: leg(-0.8, 1.0, -0.3, 0.6, 0.4), footR: t3(0.6), robeR: { bend: [-0.9, 0, 0] }, armR: t3(0.3), armL: t3(-0.4) }),
    jhHit: P(E, air(0.1, 1.0), { body: { turn: [-0.1, 0, 0] }, chest: t3(0, 0.3), head: t3(0.1, 0.1), legR: leg(-0.7, 1.3, -0.6, 0, 0), footR: t3(1.2), robeR: { bend: [-1.0, 0, 0] }, armR: t3(0.4, 0, -0.2), armL: t3(-0.5, 0, 0.2) }),
    jh4: P(E, air(0.1, 1.0), { body: { turn: [-0.1, 0, 0] }, chest: t3(0, 0.3), head: t3(0.1, 0.1), legR: leg(-0.65, 1.3, -0.55, 0, 0), footR: t3(1.1), robeR: { bend: [-0.95, 0, 0] }, armR: t3(0.4, 0, -0.2), armL: t3(-0.5, 0, 0.2) }),
    jh5: P(air(0.1, 0.9), { body: { turn: [-0.05, 0, 0] }, chest: t3(0.05, 0.15), legR: leg(-0.6, 0.6, 0, 0.8, 0.8), footR: t3(0), robeR: { bend: [-0.6, 0, 0] } }),
    jh6: P(air(0.09, 0.8), { chest: t3(0.05, 0.05), armR: t3(-0.3), armL: t3(-0.3) }),

    // throw: the near hand seizes the throat, hoists high, the tendril coils over, the far hand claws, flung down in front
    t0: plant(P(E, knees(0.25), { chest: t3(0.05, 0.2), armR: arm(-0.7, 0.4, 0, -0.5), armL: t3(-0.6, 0, 0.2) })),
    tGrab: P(E, { body: { turn: [0.08, 0, 0], move: [0, 0, 0.03] }, chest: t3(0.15, 0.4), head: t3(0.05, 0.15), armR: arm(-1.25, 0.45, 0, 0, -0.4), armL: t3(-0.5, 0, 0.2) }),
    tLift: plant(P(E, knees(0.2), { chest: t3(0, 0.35), head: t3(-0.1, 0.1), armR: arm(-1.6, 0.45, 0, -0.2, -0.4), armL: t3(-0.6, 0, 0.3), tendril: t3(0.4) })),
    tHigh: plant(P(E, { chest: { turn: [-0.2, 0.3, 0], squash: 1.04 }, head: t3(-0.3, 0.1), armR: arm(-2.3, 0.45, 0, 0, -0.4), armL: t3(-0.8, 0, 0.4), tendril: tend(0.9, 0, 0.2, 0.3, 0.3) }), { lift: 0.01 }),
    tCoil: plant(P(E, { chest: { turn: [-0.2, 0.3, 0], squash: 1.04 }, head: t3(-0.3, 0.1), armR: arm(-2.3, 0.45, 0, 0, -0.45), armL: t3(-0.9, 0, 0.4), tendril: tend(1.6, 0, 0.3, 0.5, 0.6) }), { lift: 0.01 }),
    tClaw: plant(P(E, { chest: { turn: [-0.1, 0.4, 0], squash: 1.03 }, head: t3(-0.25, 0.15), armR: arm(-2.25, 0.45, 0, 0, -0.45), armL: arm(-1.3, 0.3, -0.2, 0.5), tendril: tend(1.7, 0, 0.3, 0.5, 0.6) }), { lift: 0.01 }),
    tSlam: plant(P(E, knees(0.8), drape(0.4, -0.4), { chest: { turn: [0.55, 0.4, 0], squash: 0.94 }, head: t3(-0.2, 0.15), armR: arm(-0.6, 0.45, 0, 0, 0.3), armL: t3(-0.5, 0.2), tendril: tend(1.2, 0, 0.2, 0.2, 0.2) }), { extra: [0, 0, 0.04] }),
    tSet: plant(P(knees(0.5), drape(0.2, -0.2), { chest: t3(0.25, 0.2), head: t3(-0.1, 0.1), armR: t3(-0.3, 0.2), armL: t3(-0.2), tendril: t3(0.4) }), { extra: [0, 0, 0.02] }),

    // ===== specials =====
    // Black Pharaoh's Step: a twirl, he wraps himself in arms, robe and tendril and sinks; the code fades and moves him;
    // he unfurls with the eyes flashing
    p0: P(E, { chest: t3(-0.1, -0.4), head: t3(-0.1, -0.2), armR: t3(-0.6, -0.4, -0.6), armL: t3(-0.6, 0.4, 0.6), robe: { bend: [0.3, 0.4, 0] }, robeR: { bend: [-0.4, 0.3, 0] }, robeL: { bend: [-0.4, 0.3, 0] }, tendril: t3(0.3, 0.5) }),
    p1: plant(P(E, knees(0.5), drape(0.2, -0.2), { chest: t3(0.3, 0.2), head: t3(0.35), armR: arm(0.3, 0.6, -0.6, -1.9, 0.5), armL: arm(-0.6, -1.4, 0.6, -0.5), tendril: { turn: [1.2, 0, 0], bend: [0.8, 0, 0] } })),
    p2: plant(P(E, knees(1.0), lap(0.7, 0.95), { chest: { turn: [0.45, 0.2, 0], squash: 0.92 }, head: t3(0.45), armR: arm(0.35, 0.6, -0.6, -2.0, 0.6), armL: arm(-0.6, -1.5, 0.6, -0.45), tendril: { turn: [1.6, 0, 0], bend: [1.0, 0, 0] } })),
    p3: plant(P(knees(1.3), lap(0.95, 1.25), { chest: { turn: [0.55, 0.2, 0], squash: 0.85 }, head: t3(0.5), armR: arm(0.4, 0.6, -0.6, -2.0, 0.7), armL: arm(-0.6, -1.5, 0.6, -0.4), tendril: { turn: [1.8, 0, 0], bend: [1.2, 0, 0] } })),
    p6: plant(P(E, knees(0.2), drape(-0.3, 0.1), { chest: { turn: [-0.2, 0, 0], squash: 1.05 }, head: t3(-0.2), armR: t3(-1.2, 0, -1.0), armL: t3(-1.2, 0, 1.0), tendril: { turn: [-0.4, 0, 0], bend: [-0.3, 0, 0] } }), { lift: 0.01 }),
    p7: plant(P(E, knees(0.25), drape(-0.15, 0.05), { chest: { turn: [-0.12, 0, 0], squash: 1.03 }, head: t3(-0.12, 0.05), armR: t3(-0.9, 0, -0.7), armL: t3(-0.9, 0, 0.7), tendril: t3(-0.2) })),

    // Thousand Masks: the far hand lifts the mask before the face; a still parry stance; on a parry the mask hand
    // thrusts forward at face height
    k0: plant(P(E, knees(0.2), { chest: t3(0, -0.15), armL: arm(-0.9, -0.2, -0.3, -0.8), armR: t3(0.1) })),
    k1: plant(P(E, knees(0.3), { chest: t3(0.05, 0.1), head: t3(0.05), armL: arm(-1.0, -0.3, -0.6, -0.4), armR: arm(-0.3, 0.3, -0.3, -0.2), tendril: t3(-0.3) })),
    k2: plant(P(E, knees(0.35), drape(0.05, -0.1), { chest: t3(0.05, 0.1), head: t3(0.05), armL: arm(-1.0, -0.3, -0.6, -0.4), armR: arm(-0.35, 0.3, -0.35, -0.2), tendril: t3(-0.4) })),
    k3: plant(P(E, knees(0.38), drape(0.06, -0.12), { chest: { turn: [0.06, 0.1, 0], squash: 0.99 }, head: t3(0.06), armL: arm(-1.0, -0.3, -0.6, -0.42), armR: arm(-0.35, 0.3, -0.35, -0.25), tendril: t3(-0.42) })),
    k5: P(E, { body: { turn: [0.12, 0, 0], move: [0, 0, 0.04] }, chest: t3(0.15, 0.45), head: t3(0.05, 0.2), armL: arm(-0.75, 0.2, 0), armR: t3(0.3, 0, 0.1), tendril: t3(0.2) }, drape(-0.1, 0)),
    k6: P(E, { body: { turn: [0.11, 0, 0], move: [0, 0, 0.038] }, chest: t3(0.16, 0.47), head: t3(0.06, 0.2), armL: arm(-0.72, 0.22, 0, 0, 0.1), armR: t3(0.3, 0, 0.1), tendril: t3(0.2) }, drape(-0.1, 0)),
    k7: P({ body: { turn: [0.05, 0, 0], move: [0, 0, 0.015] }, chest: t3(0.1, 0.25), armL: arm(-0.6, 0.1, 0, -0.1), armR: t3(0.15) }),

    // Shining Trapezohedron: the near hand rises palm-up, the far hand conjures over it, draws back, flings it forward
    z0: plant(P(E, knees(0.2), { chest: t3(-0.05, -0.15), armR: arm(-1.0, 0.3, -0.2, -0.9, 0.4), armL: arm(-1.4, -0.2, 0.2, -0.6) })),
    z1: plant(P(E, knees(0.25), { chest: t3(-0.08, -0.15), head: t3(0.1), armR: arm(-1.3, 0.3, -0.3, -1.0, 0.3), armL: arm(-1.6, -0.3, 0.1, -0.7) })),
    z2: plant(P(E, knees(0.3), { chest: t3(-0.15, -0.25), head: t3(-0.1, 0.1), armR: arm(-1.5, 0.2, -0.3, -1.1, 0.2), armL: t3(-1.0, -0.1, 0.3), tendril: t3(-0.3) })),
    z3: plant(P(E, knees(0.3), { chest: t3(-0.2, -0.35), head: t3(-0.1, 0.1), armR: arm(-1.6, -0.1, -0.4, -1.3), armL: t3(-0.8, 0, 0.4), tendril: t3(-0.4) })),
    zHit: P(E, { body: { turn: [0.12, 0, 0], move: [0, 0, 0.04] }, chest: t3(0.15, 0.45), head: t3(0.05, 0.15), armR: arm(-1.25, 0.45, 0), armL: t3(0.2, 0, 0.1), tendril: t3(0.2) }, drape(-0.1, 0)),
    z5: P(E, { body: { turn: [0.11, 0, 0], move: [0, 0, 0.035] }, chest: t3(0.15, 0.42), head: t3(0.05, 0.15), armR: arm(-1.2, 0.42, 0, -0.1), armL: t3(0.2, 0, 0.1), tendril: t3(0.2) }, drape(-0.08, 0)),
    z6: P({ body: { turn: [0.06, 0, 0], move: [0, 0, 0.02] }, chest: t3(0.1, 0.25), armR: arm(-0.8, 0.3, 0, -0.3), tendril: t3(0.1) }),
    z7: plant(P(knees(0.2), { chest: t3(0.06, 0.1), armR: arm(-0.4, 0.15, 0, -0.2) })),

    // Madness, The Crawling Chaos: arms spread, head tilting, the tendril coiling up high; folds forward; the tendril
    // spears straight ahead at head height past both splayed hands
    cc0: plant(P(E, knees(0.2), { chest: t3(-0.15, 0, 0.1), head: t3(-0.1, 0, 0.3), armR: t3(-0.6, 0, -1.0), armL: t3(-0.6, 0, 1.0), tendril: { turn: [0.4, 0, 0], bend: [0.5, 0.3, 0] } })),
    cc1: plant(P(E, knees(0.1), { chest: { turn: [-0.2, 0.05, 0.12], squash: 1.04 }, head: t3(-0.2, 0.1, 0.4), armR: t3(-0.9, 0, -1.3), armL: t3(-0.9, 0, 1.3), tendril: tend(0.9, 0, 0.4, 0.6, 0.8) }), { lift: 0.01 }),
    cc2: plant(P(E, knees(0.1), { chest: { turn: [-0.22, -0.05, -0.12], squash: 1.05 }, head: t3(-0.15, -0.1, -0.35), armR: t3(-1.0, 0, -1.35), armL: t3(-1.0, 0, 1.35), tendril: tend(1.2, 0, 0.4, 0.7, 0.9) }), { lift: 0.012 }),
    cc4: plant(P(E, knees(0.5), drape(0.3, -0.3), { chest: { turn: [0.35, -0.1, 0], squash: 0.94 }, head: t3(0.2), armR: arm(-0.5, 0.3, -0.3, -1.0), armL: arm(-0.5, -0.3, 0.3, -1.0), tendril: tend(1.4, 0, 0.6, 0.8, 0.8) }), { extra: [0, 0, -0.02] }),
    cc5: plant(P(E, knees(0.6), drape(0.35, -0.35), { chest: { turn: [0.4, -0.15, 0], squash: 0.92 }, head: t3(0.25), armR: arm(-0.45, 0.3, -0.3, -1.1), armL: arm(-0.45, -0.3, 0.3, -1.1), tendril: tend(1.5, 0, 0.7, 0.9, 0.9) }), { extra: [0, 0, -0.03] }),
    ccHit: P(E, lunge(0.2), drape(-0.2, 0.05), { chest: t3(0.25, 0.35), head: t3(-0.05, 0.15), tendril: tend(2.0, -0.4, -0.3, 0, -0.6), armR: arm(-1.2, 0.6, -0.3, 0, -0.3), armL: arm(-0.9, 0.3, 0.3, 0, 0.3) }),
    cc7: P(E, lunge(0.2), drape(-0.2, 0.05), { chest: t3(0.27, 0.35), head: t3(-0.04, 0.15), tendril: tend(2.05, -0.4, -0.25, 0.05, -0.5), armR: arm(-1.15, 0.6, -0.3, 0, -0.4), armL: arm(-0.85, 0.3, 0.3, 0, 0.4) }),
    cc9: P(lunge(0.1, 0.015), { chest: t3(0.15, 0.2), tendril: tend(1.2, -0.2, 0, 0.2, 0), armR: arm(-0.6, 0.3, -0.2), armL: arm(-0.5, 0.1, 0.2) }),

    // ===== wide =====
    // knockdown: flung back onto his back (falls to the screen's left, about the feet); the tendril flops overhead
    kd0: plant(P(knees(0.2), drape(-0.3, 0.3), { chest: t3(-0.45, -0.2, 0.1), head: t3(-0.45, -0.1, 0.1), armR: t3(-0.8, 0, -0.5), armL: t3(-0.8, 0, 0.6), tendril: t3(-0.8) }), { extra: [0, 0, -0.02] }),
    kd1: P(knees(0.3), drape(-0.3, 0.4), { body: { turn: [-0.45, 0, 0], move: [0, 0.06, -0.04] }, chest: t3(-0.3, -0.15, 0.1), head: t3(-0.3, 0, 0.1), armR: t3(-1.2, 0, -0.6), armL: t3(-1.2, 0, 0.7),
      legR: leg(-0.3, 0, -0.3, 0.3, 0.3), legL: leg(-0.5, 0, -0.3, 0.3, 0.3), tendril: t3(-0.3) }),
    kd2: P(drape(-0.2, 0.5), { body: { turn: [-0.95, 0, 0], move: [0, 0.18, -0.08] }, chest: t3(-0.2, -0.1, 0.1), head: t3(-0.15, 0, 0.1), armR: t3(-1.6, 0, -0.5), armL: t3(-1.6, 0, 0.6),
      legR: leg(-0.6, 0, -0.4, 0.4, 0.4), legL: leg(-0.8, 0, -0.4, 0.4, 0.4), footR: t3(0.3), footL: t3(0.3), tendril: t3(0.4) }),
    kd3: P(drape(0.2, 0.3), { body: { turn: [-1.35, 0, 0], move: [0, 0.24, -0.1] }, chest: t3(-0.1, -0.05, 0.05), head: t3(0, 0, 0.1), armR: t3(-1.4, 0, -0.6), armL: t3(-1.4, 0, 0.7),
      legR: leg(-0.7, 0, -0.4, 0.45, 0.45), legL: leg(-0.9, 0, -0.4, 0.45, 0.45), footR: t3(0.3), footL: t3(0.3), tendril: t3(1.0, 0, 0.3) }),
    kdImpact: P(drape(0.5, 0.1), { body: { turn: [-1.55, 0, 0], move: [0, 0.2, -0.12] }, chest: { turn: [0.1, 0, 0], squash: 0.9 }, head: t3(0.15, 0, 0.1), armR: t3(0.3, 0, -0.3), armL: t3(0.5, 0, 1.0),
      legR: leg(-0.9, 0, -0.3, 0.35, 0.35), legL: leg(-1.1, 0, -0.3, 0.35, 0.35), footR: t3(0.2), footL: t3(0.2), tendril: t3(1.4, 0, 0.5) }),
    kdBounce: P(drape(0.3, 0.2), { body: { turn: [-1.42, 0, 0], move: [0, 0.26, -0.12] }, chest: t3(-0.1), head: t3(-0.1, 0, 0.15), armR: t3(0.1, 0, -0.3), armL: t3(0.2, 0, 0.8),
      legR: leg(-0.6, 0, -0.4, 0.45, 0.45), legL: leg(-0.8, 0, -0.4, 0.45, 0.45), footR: t3(0.3), footL: t3(0.3), tendril: t3(1.2, 0, 0.4) }),
    kdLie: P(drape(0.5, 0.1), { body: { turn: [-1.55, 0, 0], move: [0, 0.205, -0.12] }, chest: t3(0.05), head: t3(0.1, 0.1, 0.2), armR: t3(0.4, 0, -0.35), armL: t3(0.7, 0, 1.1),
      legR: leg(-0.75, 0, -0.5, 0.5, 0.5), legL: leg(-0.95, 0, -0.5, 0.5, 0.5), footR: t3(0.3), footL: t3(0.3), tendril: t3(1.45, 0, 0.5) }),

    // horror, The Haunter of the Dark: rises tall, arms lifted, tendril rearing; hands drawn in before the face (the
    // eyes kindle); head snaps up; the near hand reaches far ahead at head height, fingers hooked like a puppeteer's
    hr0: plant(P(E, knees(0.05), { chest: { turn: [-0.25, 0, 0], squash: 1.05 }, head: t3(-0.35), armR: t3(-2.2, 0.2, -0.5), armL: t3(-2.2, -0.2, 0.5), tendril: tend(0.8, 0, -0.2, 0.3, 0.5) }), { lift: 0.01 }),
    hr1: plant(P(E, knees(0), { chest: { turn: [-0.3, 0, 0], squash: 1.07 }, head: t3(-0.45), armR: t3(-2.5, 0.2, -0.6), armL: t3(-2.5, -0.2, 0.6), tendril: tend(1.0, 0, -0.2, 0.4, 0.6) }), { lift: 0.015 }),
    hrGather: plant(P(E, knees(0.5), drape(0.2, -0.3), { chest: { turn: [0.3, 0, 0], squash: 0.94 }, head: t3(0.4), armR: arm(-1.5, 0.8, 0.3, -1.6), armL: arm(-1.5, -0.8, -0.3, -1.6), tendril: tend(1.3, 0, 0.5, 0.7, 0.7) })),
    hrGather2: plant(P(E, knees(0.6), drape(0.25, -0.35), { chest: { turn: [0.35, 0, 0], squash: 0.92 }, head: t3(0.45, 0, 0.05), armR: arm(-1.55, 0.85, 0.3, -1.7), armL: arm(-1.55, -0.85, -0.3, -1.7), tendril: tend(1.4, 0, 0.6, 0.8, 0.8) })),
    hrSnap: plant(P(E, knees(0.4), { chest: { turn: [-0.15, 0.15, 0], squash: 1.03 }, head: t3(-0.3, 0.15), armR: arm(-1.0, 0.4, -0.2, -0.8), armL: t3(-1.0, 0, 0.5), tendril: t3(-0.3) })),
    hrReach: P(E, lunge(0.25), drape(-0.2, 0), { chest: t3(0.15, 0.4), head: t3(-0.1, 0.15), armR: arm(-1.55, 0.4, 0.2, -0.2, 0.3), armL: t3(-0.6, 0, 0.6), tendril: tend(1.0, -0.3, 0.3, 0.3, 0.3) }),
    hr8: P(E, lunge(0.25), drape(-0.2, 0), { chest: t3(0.17, 0.4), head: t3(-0.08, 0.15), armR: arm(-1.5, 0.4, 0.2, -0.2, 0.7), armL: t3(-0.6, 0, 0.6), tendril: tend(1.1, -0.3, 0.3, 0.35, 0.35) }),
    hr10: plant(P(knees(0.3), { chest: t3(0.1, 0.1), armR: arm(-0.6, 0.2, 0), armL: t3(-0.3), tendril: t3(0.3) }), { extra: [0, 0, 0.01] }),

    // intro: arms crossed over the chest, head bowed (the pharaoh); the head rises, arms open, the tendril unfurls,
    // the eyes flash with a mocking tilt; settles into the stance
    inA: plant(P(knees(0.05), { chest: t3(0.05), head: t3(0.45), armR: arm(0.4, 0.6, -0.6, -2.0, 0.6), armL: arm(-0.6, -1.5, 0.6, -0.4), tendril: { turn: [-0.9, 0, 0], bend: [-0.3, 0, 0] } })),
    inA2: plant(P(knees(0.05), { chest: { turn: [0.03, 0, 0], squash: 1.02 }, head: t3(0.42), armR: arm(0.4, 0.6, -0.6, -2.0, 0.6), armL: arm(-0.6, -1.5, 0.6, -0.4), tendril: { turn: [-0.85, 0, 0], bend: [-0.25, 0, 0] } })),
    inRise: plant(P(knees(0.1), { chest: t3(0), head: t3(0.1), armR: arm(-0.6, 0.5, 0, -0.8), armL: arm(-0.6, -0.5, 0, -0.8), tendril: t3(-0.6) })),
    inOpen: plant(P(knees(0.1), { chest: { turn: [-0.08, 0, 0], squash: 1.02 }, head: t3(-0.1), armR: t3(-0.6, 0, -0.9), armL: t3(-0.6, 0, 0.9), tendril: t3(-0.4) })),
    inUnfurl: plant(P(E, { chest: { turn: [-0.12, 0, 0], squash: 1.04 }, head: t3(-0.15, 0.1, 0.25), armR: t3(-0.7, 0, -1.0), armL: t3(-0.7, 0, 1.0), tendril: tend(0.6, 0, 0.2, -0.3, -0.6) }), { lift: 0.008 }),
    inUnfurl2: plant(P(E, { chest: { turn: [-0.1, 0, 0], squash: 1.03 }, head: t3(-0.1, -0.1, -0.25), armR: t3(-0.65, 0, -0.95), armL: t3(-0.65, 0, 0.95), tendril: tend(0.5, 0.2, 0.25, -0.2, -0.4) }), { lift: 0.006 }),
    inSettle: plant(P(E, knees(0.2), { chest: t3(0.08), head: t3(0, 0.05, 0.1), armR: t3(-0.2, 0, -0.2), armL: t3(-0.2, 0, 0.2), tendril: t3(0.1) })),
    inSettle2: plant(P(knees(0.1), { chest: t3(0.03), tendril: t3(0.03) })),
  };
  // walkoff (Horror beat 4): the walk with the near hand raised, carrying the crossbar, eyes on
  for (const w of ['walkA', 'walkPassA', 'walkB', 'walkPassB']) poses[`off${w.slice(4)}`] = P(poses[w], E, raised);
  poses.k4 = poses.k2;

  // Clips. Keys are [frame, pose, ease]; on twos at 12 fps unless fps says otherwise. Frame counts per the contract
  // (design/clips/nyarlathotep.md); a one-shot's last key frame is its frame count - 1.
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
    victory: { loop: true, keys: [[0, 'vicA'], [4, 'vicA2'], [10, 'vicB'], [14, 'vicB'], [20, 'vicA']] },

    // ---- G2 normals ----
    '5L': { keys: [[0, 'l0', S], [1, 'l1', S], [2, 'lHit', S], [3, 'l3', S], [4, 'l4']] },
    '5M': { keys: [[0, 'm0', S], [1, 'm1', S], [2, 'm2', S], [3, 'mHit', S], [4, 'm4', S], [5, 'm5', S], [6, 'breathe']] },
    '5H': { keys: [[0, 'h0', S], [1, 'h1', S], [2, 'h2', S], [3, 'h3', S], [4, 'hHit', S], [5, 'h5', S], [6, 'h6', S], [7, 'h7', S], [8, 'breathe']] },
    '5E': { keys: [[0, 'e0', S], [1, 'e1', S], [2, 'e2', S], [3, 'e3', S], [4, 'eHit', S], [5, 'e5', S], [6, 'e6', S], [7, 'e7', S], [8, 'e8', S], [9, 'breathe']] },
    '2L': { keys: [[0, 'cl0', S], [1, 'cl1', S], [2, 'clHit', S], [3, 'cl3', S], [4, 'crouch']] },
    '2H': { keys: [[0, 'sw0', S], [1, 'sw1', S], [2, 'sw1'], [3, 'sw3', S], [4, 'swHit', S], [5, 'sw5', S], [6, 'sw6', S], [7, 'crouchLow', S], [8, 'crouch']] },
    jL: { keys: [[0, 'jl0', S], [1, 'jl1', S], [2, 'jlHit', S], [3, 'jl3', S], [4, 'jl4']] },
    jH: { keys: [[0, 'jh0', S], [1, 'jh1', S], [2, 'jh2', S], [3, 'jhHit', S], [4, 'jh4', S], [5, 'jh5', S], [6, 'jh6']] },
    throw: { keys: [[0, 't0', S], [1, 'tGrab'], [2, 'tGrab', S], [3, 'tLift', S], [4, 'tHigh', S], [5, 'tCoil', S], [6, 'tClaw', S], [7, 'tSlam', S], [8, 'tSet', S], [9, 'landSettle']] },

    // ---- G3 specials + madness ----
    special1: { keys: [[0, 'p0', S], [1, 'p1', S], [2, 'p2', S], [3, 'p3', S], [5, 'p3', S], [6, 'p6', S], [7, 'p7', S], [8, 'landSettle', S], [9, 'breathe']] },
    special2: { keys: [[0, 'k0', S], [1, 'k1', S], [2, 'k2', S], [3, 'k3', S], [4, 'k4', S], [5, 'k5', S], [6, 'k6', S], [7, 'k7', S], [8, 'landSettle', S], [9, 'breathe']] },
    special3: { keys: [[0, 'z0', S], [1, 'z1', S], [2, 'z2', S], [3, 'z3', S], [4, 'zHit', S], [5, 'z5', S], [6, 'z6', S], [7, 'z7', S], [8, 'landSettle', S], [9, 'breathe']] },
    madness: { keys: [[0, 'cc0', S], [1, 'cc1', S], [2, 'cc2'], [3, 'cc2', S], [4, 'cc4', S], [5, 'cc5', S], [6, 'ccHit', S], [7, 'cc7', S], [8, 'cc7', S], [9, 'cc9', S], [10, 'landSettle', S], [11, 'breathe']] },

    // ---- G4 wide ----
    knockdown: { keys: [[0, 'kd0', S], [1, 'kd1', S], [2, 'kd2', S], [3, 'kd3', S], [4, 'kdImpact', S], [5, 'kdBounce', S], [6, 'kdImpact', S], [7, 'kdLie'], [9, 'kdLie']] },
    horror: { keys: [[0, 'hr0', S], [1, 'hr1', S], [2, 'hrGather', S], [3, 'hrGather2'], [4, 'hrGather2', S], [5, 'hrSnap', S], [6, 'hrReach', S], [7, 'hr8'], [8, 'hr8', S], [9, 'hr10', S], [10, 'landSettle', S], [11, 'breathe']] },
    intro: { keys: [[0, 'inA'], [3, 'inA2'], [5, 'inA', S], [7, 'inRise'], [9, 'inOpen', S], [11, 'inUnfurl', S], [13, 'inUnfurl2', S], [15, 'inUnfurl', S], [17, 'inSettle'], [19, 'inSettle2'], [21, 'rest']] },
    walkoff: { loop: true, keys: [[0, 'offA'], [2, 'offPassA'], [4, 'offB'], [6, 'offPassB'], [8, 'offA']] },
  };

  // The hem shadows (`hem`, on root) follow the body's lifts, tilts and slides, but stay on the floor when he
  // crouches (a body drop) and when he lies down (big tilts).
  for (const pose of Object.values(poses)) {
    const b = pose.body;
    if (!b || pose.hem) continue;
    const tilt = b.turn?.[0] ?? 0, m = b.move ?? [0, 0, 0];
    if (Math.abs(tilt) > 0.5) continue;
    pose.hem = { turn: [tilt, 0, 0], move: [m[0], Math.max(0, m[1]), m[2]] };
  }

  // calibration poses while keying (empty when delivered)
  const TEST = [
  ];
  TEST.forEach((t, k) => { poses[`zz${k}`] = t; });
  if (TEST.length) clips.zz = { ease: 'step', keys: TEST.map((t, k) => [k, `zz${k}`]) };
  return { poses, clips };
}
