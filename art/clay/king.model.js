// "The King in Yellow, in clay: a tall, gaunt figure 2.1 m tall in heavy, tattered yellow-ochre robes and a
//  pointed hood, widest at the ragged hem, a pallid expressionless mask for a face, pale bony hands and bare
//  feet, a plum lining showing through the rags, a stitched spiral Yellow Sign on the chest and a long
//  cloth mantle trailing from the shoulders like a whip. Elegant, still, long-range." Clips: rest (fighting
//  stance) + idle breath. Strikers: L right sleeve lash (armR, near side), M left sleeve lash (armL, far side,
//  swings in front), H kick under the robe (legR + footR; the robe's front panel `hem` bends with it),
//  E mantle (a long cloth whip, the longest reach in the cast).
// Rig: the shared biped rig in lib/biped.js (body > chest > head/arms; legs on body; feet on legs), plus
// hem (front robe panel, on body) and mantle (on chest). Game staging: body turned [0, -0.6, 0] at rest.
import { bareLeg, floorCut as cut, idleClip, rng, ribbon, slab, ankleOffset, kneeBend, mergePose } from './lib/biped.js';

export const meta = { name: 'king', reference: '../../design/mockups/king.png', light: 'studio', backdrop: 0xeedcc0 };

export function build(kit) {
  const { sd, op, piece, root, onSurface } = kit;
  const OCHRE = 0xc09a50, OCHRE_D = 0xa6843e, PLUM = 0x7e4e6e, PLUM_D = 0x4e3045, MASK = 0xeee6cf,
    BONE = 0xe2d3b0, SIGN = 0x7a4566;
  const CLOTH = { detail: 1.5, prints: 0.8, shine: 0.18, scale: 9, wax: 0.55, tint: 0.7 };
  const SKIN = { detail: 1.1, prints: 0.6, shine: 0.24, scale: 8, wax: 0.7, tint: 0.5 };
  const floorCut = (f) => cut(kit, f);
  const add3 = (a, b, k = 1) => a.map((x, i) => x + b[i] * k);
  const nrm = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };

  // ---- body: pivot at the feet, turned toward the sprite camera. The skirt, widest at the ragged hem ----
  const body = root.part('body', { turn: [0, -0.6, 0] });
  body.attach('Core', [0, 0.52, 0.02]);
  const ZS = 1.15;                                                   // deeper than wide: a broad side silhouette
  const cone = (rb, rt, y0, y1) => op.scale(sd.capsule([0, y0, 0], [0, y1, 0], rb, rt), 1, 1, ZS);
  let skirt = cone(0.3, 0.115, 0.02, 0.52);
  // drapery: heavy folds from the waist to the hem, fattening as they fall
  const rand = rng(91);
  for (let i = 0; i < 13; i++) {
    const a = (i / 13) * Math.PI * 2 + rand() * 0.3;
    const top = [Math.sin(a) * 0.1, 0.5, Math.cos(a) * 0.1 * ZS], bot = [Math.sin(a) * 0.3, 0.0, Math.cos(a) * 0.3 * ZS];
    skirt = op.blend(0.035, skirt, sd.capsule(top, bot, 0.018, 0.04 + rand() * 0.015));
  }
  const folded = skirt;
  // the ragged hem: notches torn out of the rim, some deep, some shallow
  const notches = [];
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2 + rand() * 0.2, h = 0.08 + rand() * 0.14;
    notches.push(sd.ellipsoid(Math.sin(a) * 0.33, 0.0, Math.cos(a) * 0.33 * ZS, 0.026 + rand() * 0.016, h, 0.07));
  }
  // an arch at the front where the bare feet step out
  const arch = sd.ellipsoid(-0.05, 0.0, 0.33, 0.13, 0.14, 0.16);
  skirt = op.carve(0.012, skirt, op.union(...notches, arch));
  const lining = op.carve(0.01, cone(0.275, 0.16, 0.0, 0.34), sd.ellipsoid(-0.05, 0.0, 0.33, 0.112, 0.12, 0.14));
  // the robe's front panel (between ±50° of +Z) is its own part, so it can flick up with a kick
  const half = sd.box(0, 0.5, 1.0, 1.5, 1.0, 1.0, 0.001);
  const wedge = op.intersect(op.rotateY(half, 0.7), op.rotateY(half, -0.7));
  body.add(piece(floorCut(op.carve(0.002, skirt, wedge)), OCHRE, { seed: 1, detail: 29, floor: 0, lumps: 1, material: CLOTH }));
  body.add(piece(floorCut(op.carve(0.002, lining, wedge)), PLUM, { seed: 2, detail: 18, floor: 0, lumps: 0.6, material: CLOTH }));
  // a torn over-robe: a second layer cut into long strips that end in ragged points, some near the floor
  const halfUp = sd.box(0, 1, 0, 3, 1, 3, 0.001);                // y > 0
  const strips = [];
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2 + rand() * 0.2, yb = 0.07 + rand() * 0.15, w = 0.062 + rand() * 0.012;
    const v = op.intersect(op.move(op.rotateZ(halfUp, 1.2), 0, yb, 0), op.move(op.rotateZ(halfUp, -1.2), 0, yb, 0));
    strips.push(op.rotateY(op.intersect(sd.box(0, 0.6, 0.6, w, 0.6, 0.6, 0.004), v), a + 0.15));
  }
  const over = op.intersect(op.intersect(op.inflate(folded, 0.022), sd.box(0, 0.4, 0, 0.6, 0.22, 0.6, 0.01)), op.union(...strips));
  body.add(piece(op.carve(0.002, over, wedge), OCHRE_D, { seed: 5, detail: 28, lumps: 1, material: CLOTH }));
  const hem = body.part('hem', { at: [0, 0.5, 0.1] }).bend({ bones: 3 });
  hem.add(piece(op.intersect(op.inflate(over, 0.003), wedge), OCHRE_D, { seed: 6, detail: 30, lumps: 1, material: CLOTH }));
  hem.add(piece(floorCut(op.intersect(op.inflate(skirt, 0.004), wedge)), OCHRE, { seed: 3, detail: 30, floor: 0, lumps: 1, material: CLOTH }));
  hem.add(piece(floorCut(op.intersect(lining, wedge)), PLUM, { seed: 4, detail: 16, floor: 0, lumps: 0.6, material: CLOTH }));

  // ---- legs: bare, bony legs under the robe; the near (right) leg forward, the kicker ----
  const { foot: footR, toe } = bareLeg(kit, body, {
    side: -1, hip: [-0.07, 0.47, 0.03], knee: [-0.1, 0.28, 0.15], ankle: [-0.105, 0.06, 0.21], footDir: [-0.12, 1],
    footLen: 0.11, skin: BONE, mat: SKIN, seed: 20, detail: 38, footDetail: 76,
  });
  footR.attach('Strike_H', toe);
  bareLeg(kit, body, {
    side: 1, hip: [0.07, 0.47, -0.03], knee: [0.11, 0.27, 0.0], ankle: [0.13, 0.06, -0.12], footDir: [0.6, 0.8],
    footLen: 0.11, skin: BONE, mat: SKIN, seed: 30, detail: 26, footDetail: 50,
  });

  // ---- chest: pivot at the waist; leans in a little ----
  const chest = body.part('chest', { at: [0, 0.52, 0], turn: [0.1, -0.05, 0] });
  let torso = op.blend(0.05,
    sd.ellipsoid(0, 0.55, 0, 0.11, 0.07, 0.095),
    sd.ellipsoid(0, 0.645, 0.005, 0.12, 0.11, 0.095),
    sd.ellipsoid(0, 0.735, -0.01, 0.16, 0.055, 0.10));
  for (const a of [-0.9, -0.35, 0.3, 0.85, 2.6, 3.4]) {           // a few long folds down the robe
    torso = op.blend(0.03, torso, sd.capsule([Math.sin(a) * 0.11, 0.73, Math.cos(a) * 0.08], [Math.sin(a) * 0.105, 0.52, Math.cos(a) * 0.09], 0.016, 0.022));
  }
  chest.add(piece(torso, OCHRE, { seed: 10, detail: 38, lumps: 0.9, material: CLOTH }));
  // the shoulder cape: a second layer of rags over the shoulders, torn at its edge
  let cape = op.intersect(op.inflate(torso, 0.022), sd.box(0, 0.83, -0.02, 0.3, 0.11, 0.3, 0.01));
  const capeNotches = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + rand() * 0.25;
    capeNotches.push(sd.ellipsoid(Math.sin(a) * 0.17, 0.72, Math.cos(a) * 0.11, 0.025, 0.03 + rand() * 0.035, 0.04));
  }
  cape = op.carve(0.008, cape, op.union(...capeNotches));
  chest.add(piece(cape, OCHRE_D, { seed: 11, detail: 36, lumps: 0.9, material: CLOTH }));
  // the Yellow Sign: a stitched spiral pressed on the right breast (the near side)
  const sc = [-0.02, 0.635, -0.02], F = nrm([-0.35, 0.0, 1]), U = nrm([1, 0, 0.35]), V = [0, 1, 0];
  const spiral = [];
  for (let k = 0; k <= 30; k++) {
    const t = k / 30, th = t * Math.PI * 4.2, r = 0.05 + t * 0.55;
    spiral.push(onSurface(torso, sc, add3(F, add3(U.map((x) => x * Math.cos(th)), V, Math.sin(th)), r), -0.003));
  }
  for (let k = 1; k <= 6; k++) {                                   // the sign's tail, falling away down the robe
    spiral.push(onSurface(torso, sc, add3(F, add3(U.map((x) => x * (0.6 - k * 0.04)), V, -0.1 - k * 0.12), 1), -0.003));
  }
  chest.add(piece(sd.coil(spiral, 0.014), SIGN, { seed: 12, detail: 85, lumps: 0.3, dents: 0, material: SKIN }));

  // ---- head: a deep pointed hood, and the pallid mask inside it ----
  const head = chest.part('head', { at: [0, 0.79, 0.01], turn: [0.06, -0.08, 0.07] });
  let hood = op.blend(0.04,
    sd.ellipsoid(0, 0.875, 0.0, 0.095, 0.105, 0.105),
    sd.capsule([0, 0.93, -0.03], [0, 1.0, -0.1], 0.06, 0.014),          // the hood's peak, swept back
    sd.ellipsoid(0, 0.79, -0.015, 0.135, 0.05, 0.11));                  // the drape onto the shoulders
  hood = op.carve(0.014, hood, sd.ellipsoid(0, 0.865, 0.12, 0.066, 0.092, 0.075));
  head.add(piece(hood, OCHRE, { seed: 40, detail: 42, lumps: 0.8, dents: 1.2, material: CLOTH }));
  head.add(piece(sd.ellipsoid(0, 0.86, 0.045, 0.066, 0.088, 0.06), PLUM_D, { seed: 41, detail: 50, lumps: 0.3, dents: 0, ao: 0.6, material: CLOTH }));
  // the mask: a long, smooth oval with a narrow chin; eye slits, nothing more
  const mask = op.blend(0.02, sd.ellipsoid(0, 0.878, 0.085, 0.05, 0.06, 0.04), sd.ellipsoid(0, 0.832, 0.085, 0.034, 0.045, 0.034));
  head.add(piece(mask, MASK, { seed: 42, detail: 75, lumps: 0.25, dents: 0, material: SKIN }));
  for (const s of [-1, 1]) {
    const pts = [];
    for (let k = 0; k <= 8; k++) pts.push(onSurface(mask, [0, 0.885, 0.07], [s * (0.15 + k * 0.05), 0.04 - k * 0.006, 1], -0.002));
    head.add(piece(sd.coil(pts, 0.007), PLUM_D, { seed: s < 0 ? 43 : 44, detail: 300, lumps: 0.1, dents: 0, material: SKIN }));
  }
  head.attach('Head', [0, 0.99, -0.02]);

  // ---- arms: wide bell sleeves (bending strikers) with bony hands and a lashing rag at each cuff ----
  const arms = [
    ['armR', -1, 'Strike_L', [-0.15, 0.735, 0.0], [-0.205, 0.6, 0.07], [-0.2, 0.52, 0.19]],
    ['armL', 1, 'Strike_M', [0.15, 0.735, 0.0], [0.2, 0.6, 0.09], [0.12, 0.62, 0.22]],
  ];
  for (const [name, s, tip, sh, el, cuff] of arms) {
    const arm = chest.part(name, { at: sh }).bend({ bones: 3 });
    const dir = nrm(cuff.map((x, i) => x - el[i]));
    let sleeve = op.blend(0.03,
      sd.ellipsoid(sh[0] + s * 0.01, sh[1], sh[2], 0.05, 0.052, 0.055),
      sd.capsule(sh, el, 0.042, 0.045), sd.capsule(el, cuff, 0.045, 0.08));
    sleeve = op.carve(0.01, sleeve, sd.sphere(...add3(cuff, dir, 0.075), 0.07));     // open the cuff
    const cuffNotches = [];                                        // and tear its rim
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + rand() * 0.4, u = nrm([dir[2], 0, -dir[0]]), w = [0, 1, 0];
      cuffNotches.push(sd.sphere(...add3(add3(add3(cuff, dir, 0.02), u, Math.cos(a) * 0.085), w, Math.sin(a) * 0.085), 0.022));
    }
    sleeve = op.carve(0.006, sleeve, op.union(...cuffNotches));
    arm.add(piece(op.skin(sleeve, sd.sphere(...add3(cuff, dir, 0.03), 0.07), 0.012), PLUM, { seed: s < 0 ? 51 : 61, detail: 44, lumps: 0.4, dents: 0, material: CLOTH }));
    // the hand: a narrow palm and four long, bony fingers, curling
    const wrist = add3(cuff, dir, -0.01), palm = add3(cuff, dir, 0.045);
    let hand = op.blend(0.012, sd.capsule(wrist, palm, 0.02, 0.026), sd.ellipsoid(...palm, 0.024, 0.026, 0.024));
    const side = nrm([dir[2], 0, -dir[0]]);
    for (let f = 0; f < 4; f++) {
      const a = (f - 1.5) * 0.4, base = add3(palm, side, a * 0.035);
      const mid = add3(add3(base, dir, 0.045), side, a * 0.02);
      const end = add3(add3(mid, dir, 0.03), [0, -1, 0], 0.025 + f * 0.003);
      hand = op.blend(0.008, hand, sd.capsule(base, mid, 0.0105, 0.0095), sd.capsule(mid, end, 0.0095, 0.007), sd.sphere(...mid, 0.011));
    }
    arm.add(piece(hand, BONE, { seed: s < 0 ? 52 : 62, detail: 95, lumps: 0.4, dents: 0.5, material: SKIN }));
    // the lash: the sleeve's lower lip drawn out into a long, hanging dagged point past the hand
    const lip = add3(add3(cuff, dir, -0.005), [0, -1, 0], 0.055);
    const rag = [lip, add3(add3(lip, dir, 0.07), [0, -1, 0], 0.07), add3(add3(lip, dir, 0.12), [0, -1, 0], 0.15)];
    sleeve = op.blend(0.02, sleeve, ribbon(kit, rag, 0.05, 0.026, { flat: 0.6 }));
    arm.add(piece(sleeve, OCHRE, { seed: s < 0 ? 50 : 60, detail: 40, lumps: 0.9, material: CLOTH }));
    arm.attach(tip, rag[rag.length - 1]);
    arm.attach(s > 0 ? 'LeftHand' : 'RightHand', palm);
  }

  // ---- mantle: a long torn stole from the back of the shoulders, trailing like a train; a flat cloth slab
  //      whose broad face looks at the side camera (the game's view), plum lining peeking at its lower edge ----
  const mantle = chest.part('mantle', { at: [0, 0.76, -0.1] }).bend({ bones: 3 });
  // a strip's outline in the (z, y) plane along a wavy centreline from a to b, half-width hw(t), torn edges
  const strip = (a, b, n, amp, hw, tear, seed) => {
    const rr = rng(seed), c = [], top = [], bot = [];
    for (let k = 0; k <= n; k++) {
      const t = k / n, w = Math.sin(t * Math.PI * 1.7 + 0.5) * amp * Math.min(1, t * 3);
      c.push([a[0] + (b[0] - a[0]) * t + w, a[1] + (b[1] - a[1]) * t + w * 0.5]);
    }
    for (let k = 0; k <= n; k++) {
      const p = c[k], q = c[Math.min(n, k + 1)], o = c[Math.max(0, k - 1)];
      const d = nrm([q[0] - o[0], q[1] - o[1], 0]), m = [-d[1], d[0]], h = hw(k / n);
      const j1 = k > 1 && rr() < tear ? 0.45 : 1, j2 = k > 1 && rr() < tear ? 0.45 : 1;
      top.push([p[0] + m[0] * h * j1, p[1] + m[1] * h * j1]);
      bot.push([p[0] - m[0] * h * j2, p[1] - m[1] * h * j2]);
    }
    const e = c[n], d = nrm([e[0] - c[n - 1][0], e[1] - c[n - 1][1], 0]);
    return { poly: [...top, [e[0] + d[0] * 0.05, e[1] + d[1] * 0.05], ...bot.reverse()], tip: [e[0] + d[0] * 0.05, e[1] + d[1] * 0.05] };
  };
  const toModel = (f, x) => op.move(op.rotateY(f, -Math.PI / 2), x, 0, 0);   // slab x -> model z
  const stole = strip([-0.07, 0.8], [-0.62, 0.13], 14, 0.06, (t) => 0.062 + Math.sin(Math.min(1, t * 2.5) * 1.5) * 0.032 - t * t * 0.062, 0.3, 77);
  mantle.add(piece(toModel(slab(stole.poly, 0.021, 0.009), -0.06), OCHRE, { seed: 70, detail: 96, lumps: 0.9, material: CLOTH }));
  const under = strip([-0.16, 0.66], [-0.58, 0.12], 10, 0.05, (t) => 0.036 + Math.sin(Math.min(1, t * 2.5) * 1.5) * 0.02 - t * t * 0.03, 0.2, 78);
  mantle.add(piece(toModel(slab(under.poly.map(([z, y]) => [z + 0.012, y - 0.035]), 0.021, 0.009), -0.025), PLUM, { seed: 72, detail: 96, lumps: 0.6, material: CLOTH }));
  mantle.attach('Strike_E', [-0.06, stole.tip[1], stole.tip[0]]);

  // ---- poses ----
  // Staging: body is turned -0.6 about y, so the model's forward (+Z) points at the camera and the screen's right, and
  // its left side (+X) points away from the camera and also to the screen's right. A hanging limb's z turn swings it
  // along the screen (+z for the right arm/leg, toward +X), then its x turn raises it forward. A body `move` is in world
  // space (+z = screen right). The robe is the body: it squashes (crouch) and slides (lunges), never tips on its feet.
  const GEO = { R: { hip: [-0.07, 0.47, 0.03], ankle: [-0.105, 0.06, 0.21], rAnkle: 0.026 }, L: { hip: [0.07, 0.47, -0.03], ankle: [0.13, 0.06, -0.12], rAnkle: 0.026 } };
  const P = mergePose;
  // the knee fold that lifts an ankle by `dy` (body frame), found by bisection
  const kneeFor = (t, dy) => {
    let lo = 0, hi = 1.5;
    for (let n = 0; n < 30; n++) { const k = (lo + hi) / 2; (ankleOffset(GEO[t], kneeBend(t, k)[`leg${t}`]).at(1) < dy ? (lo = k) : (hi = k)); }
    return (lo + hi) / 2;
  };
  // R(s, z, pose): the robe squashed by s (knees folded inside so the bare feet stay on the floor, the unsquashed front
  // panel lifted back to the floor and pooled), slid z forward along the screen, with `pose` on top.
  const R = (s = 1, z = 0, pose = {}) => {
    const dk = 0.47 * (1 - s);
    const base = P(kneeBend('R', dk > 0 ? kneeFor('R', dk) : 0), kneeBend('L', dk > 0 ? kneeFor('L', dk) : 0),
      { body: { squash: s, move: [0, 0, z] }, hem: { bend: [-1.2 * (1 - s), 0, 0], move: [0, dk, 0] } });
    const out = P(base, pose);
    if (pose.hem?.bend && dk) out.hem = { ...out.hem, move: [0, dk, 0] };
    return out;
  };
  const knees = (k) => P(kneeBend('R', k), kneeBend('L', k));
  // AIR(h, k, pose): in the air (in place), body raised h, knees tucked k
  const AIR = (h, k, pose = {}) => P(knees(k), { body: { move: [0, h, 0] } }, pose);
  const bend3 = (a, b, c) => [[a, 0, 0], [b, 0, 0], [c, 0, 0]];
  const arm = (x, z, e = 0, w = 0, y = 0) => ({ turn: [x, y, z], bend: bend3(0, e, w) });

  const breathe = {
    chest: { squash: 1.02, turn: [-0.03, 0, 0] },
    head: { turn: [-0.04, 0.03, -0.03] },
    armR: { bend: [0.06, 0, -0.03] }, armL: { bend: [0.06, 0, 0.03] },
    mantle: { bend: [0.12, 0.04, 0] }, hem: { bend: [-0.03, 0, 0] },
  };
  // strike poses (each striker at full reach, keyed a little long for the 0.83x staging)
  const lashL = R(1, 0.08, { armR: arm(-1.3, 0.5, 0.1, 0.2), chest: { turn: [0.15, 0.45, 0] }, armL: arm(0.25, 0.2), mantle: { bend: [0.25, 0, 0] } });
  const lashM = R(1, 0.06, { armL: arm(-1.0, 0.7, 0.2, 0.2), chest: { turn: [0.1, -0.2, 0] }, armR: arm(0.3, -0.2), mantle: { bend: [0.2, 0.1, 0] } });
  const kickH = R(1, 0.04, { legR: { turn: [-1.3, 0, 0.5], bend: [[0, 0, 0], [0.1, 0, 0]] }, footR: { turn: [0.5, 0, 0] }, hem: { bend: [-1.0, 0, 0] },
    chest: { turn: [-0.2, 0.2, 0] }, armR: arm(-0.35, -0.45), armL: arm(-0.3, 0.55), mantle: { bend: [0.2, 0, 0] } });
  const whipE = R(1, 0.1, { mantle: { bend: [[3.9, 0, 0], [-0.1, 0, 0], [0, 0, 0]] }, chest: { turn: [0.25, 0.5, 0] }, armR: arm(0.4, -0.25), armL: arm(0.2, 0.35) });

  const poses = {
    breathe, lashL, lashM, kickH, whipE,

    // -- walk: a stately glide; the robe bobs, the hem swishes, sleeves and mantle swing --
    walkA: { body: { move: [0, -0.006, 0] }, legR: { turn: [-0.3, 0, 0] }, footR: { turn: [0.3, 0, 0] }, legL: { turn: [0.25, 0, 0] }, footL: { turn: [-0.25, 0, 0] },
      hem: { bend: [-0.18, 0, 0.04] }, chest: { turn: [0.03, -0.06, 0.03] }, head: { turn: [0, 0.05, -0.02] },
      armR: arm(0.18, 0), armL: arm(-0.2, 0), mantle: { bend: [0.12, 0.06, 0.04] } },
    walkPassA: { body: { move: [0, 0.012, 0] }, ...kneeBend('L', 0.4), hem: { bend: [0.04, 0, 0] }, chest: { turn: [0.02, 0, 0] },
      armR: arm(0.05, 0), armL: arm(-0.05, 0), mantle: { bend: [0.2, 0, 0] } },
    walkB: { body: { move: [0, -0.006, 0] }, legL: { turn: [-0.3, 0, 0] }, footL: { turn: [0.3, 0, 0] }, legR: { turn: [0.25, 0, 0] }, footR: { turn: [-0.25, 0, 0] },
      hem: { bend: [-0.12, 0, -0.04] }, chest: { turn: [0.03, 0.06, -0.03] }, head: { turn: [0, -0.05, 0.02] },
      armR: arm(-0.2, 0), armL: arm(0.18, 0), mantle: { bend: [0.12, -0.06, -0.04] } },
    walkPassB: { body: { move: [0, 0.012, 0] }, ...kneeBend('R', 0.4), hem: { bend: [0.02, 0, 0] }, chest: { turn: [0.02, 0, 0] },
      armR: arm(-0.05, 0), armL: arm(0.05, 0), mantle: { bend: [0.2, 0, 0] } },

    // -- crouch: the robe pools wide, the chest hunches, the sleeves drawn in --
    crouchDip: R(0.93, 0, { chest: { turn: [0.08, 0, 0] }, head: { turn: [-0.05, 0, 0] } }),
    crouchLow: R(0.72, 0, { chest: { turn: [0.4, 0, 0], squash: 0.96 }, head: { turn: [-0.3, 0, 0] }, armR: arm(-0.35, 0.1, -0.6), armL: arm(-0.35, -0.1, -0.6), mantle: { bend: [0.1, 0, 0] } }),
    crouch: R(0.76, 0, { chest: { turn: [0.35, 0, 0] }, head: { turn: [-0.25, 0, 0] }, armR: arm(-0.3, 0.1, -0.5), armL: arm(-0.3, -0.1, -0.5), mantle: { bend: [0.08, 0, 0] } }),

    // -- jump (in place; the game moves it) --
    jumpSquat: R(0.82, 0, { chest: { turn: [0.25, 0, 0] }, head: { turn: [-0.2, 0, 0] }, armR: arm(0.35, -0.2), armL: arm(0.35, 0.2), mantle: { bend: [0.05, 0, 0] } }),
    jumpStretch: R(1.1, 0, { chest: { turn: [-0.12, 0, 0] }, head: { turn: [-0.15, 0, 0] }, armR: arm(-0.7, -0.35), armL: arm(-0.7, 0.35), mantle: { bend: [0.3, 0, 0] }, hem: { bend: [0.1, 0, 0] } }),
    jumpRise: AIR(0.08, 0.5, { chest: { turn: [0.05, 0, 0] }, armR: arm(-0.5, -0.3), armL: arm(-0.5, 0.3), hem: { bend: [-0.2, 0, 0] }, mantle: { bend: [0.15, 0, 0] } }),
    jumpPeak: AIR(0.12, 0.9, { chest: { turn: [0.15, 0, 0] }, head: { turn: [-0.15, 0, 0] }, armR: arm(-0.6, -0.5, -0.3), armL: arm(-0.6, 0.5, -0.3), hem: { bend: [-0.45, 0, 0] }, mantle: { bend: [0.5, 0, 0] } }),
    jumpFall: AIR(0.09, 0.4, { chest: { turn: [0.0, 0, 0] }, head: { turn: [-0.1, 0, 0] }, armR: arm(-1.0, -0.4), armL: arm(-1.0, 0.4), hem: { bend: [-0.6, 0, 0] }, mantle: { bend: [0.8, 0, 0] } }),
    jumpReach: AIR(0.03, 0.05, { legR: { turn: [-0.1, 0, 0] }, legL: { turn: [-0.1, 0, 0] }, footR: { turn: [0.25, 0, 0] }, footL: { turn: [0.25, 0, 0] },
      chest: { turn: [-0.05, 0, 0] }, armR: arm(-0.8, -0.35), armL: arm(-0.8, 0.35), hem: { bend: [-0.4, 0, 0] }, mantle: { bend: [0.6, 0, 0] } }),
    land: R(0.8, 0, { chest: { turn: [0.3, 0, 0], squash: 0.95 }, head: { turn: [-0.25, 0, 0] }, armR: arm(-0.45, -0.25), armL: arm(-0.45, 0.25), mantle: { bend: [-0.05, 0, 0] } }),
    landSettle: R(0.96, 0, { chest: { turn: [0.08, 0, 0] }, head: { turn: [-0.05, 0, 0] }, mantle: { bend: [0.05, 0, 0] } }),

    // -- dash: a low glide forward, sleeves and mantle streaming --
    dashBack: R(0.95, -0.02, { chest: { turn: [-0.15, 0, 0] }, head: { turn: [0.08, 0, 0] }, armR: arm(0.25, -0.1), armL: arm(0.25, 0.1), mantle: { bend: [0.15, 0, 0] } }),
    dashGo: R(0.92, 0.06, { chest: { turn: [0.35, 0.1, 0] }, head: { turn: [-0.3, 0, 0] }, armR: arm(0.7, -0.2), armL: arm(0.7, 0.25), hem: { bend: [0.35, 0, 0] }, mantle: { bend: [0.8, 0, 0] } }),
    dashGlide: R(0.92, 0.05, { chest: { turn: [0.3, 0.1, 0] }, head: { turn: [-0.25, 0, 0] }, armR: arm(0.6, -0.2), armL: arm(0.6, 0.2), hem: { bend: [0.3, 0, 0] }, mantle: { bend: [0.65, 0, 0.05] } }),
    dashBrake: R(0.9, 0.02, { chest: { turn: [-0.1, 0, 0] }, head: { turn: [0.05, 0, 0] }, armR: arm(-0.45, -0.15), armL: arm(-0.45, 0.15), hem: { bend: [-0.4, 0, 0] }, mantle: { bend: [0.3, 0, 0] } }),

    // -- block: both sleeves crossed before the mask, the far sleeve in front --
    blockFlinch: R(0.94, -0.01, { chest: { turn: [-0.08, -0.1, 0] }, head: { turn: [0.15, 0, 0] }, armR: arm(-1.2, 0.2, -0.8), armL: arm(-1.0, -0.4, -0.8), mantle: { bend: [0.1, 0, 0] } }),
    block: R(0.9, 0, { chest: { turn: [0.12, 0.05, 0] }, head: { turn: [0.15, 0, 0] }, armR: arm(-1.5, 0.3, -1.0), armL: arm(-1.25, -0.6, -0.9), mantle: { bend: [0.05, 0, 0] } }),
    blockHold: R(0.88, 0, { chest: { turn: [0.16, 0.05, 0], squash: 0.98 }, head: { turn: [0.18, 0, 0] }, armR: arm(-1.5, 0.3, -1.1), armL: arm(-1.25, -0.6, -1.0), mantle: { bend: [0.05, 0, 0] } }),

    // -- hit --
    hit0: R(0.97, -0.02, { chest: { turn: [-0.35, -0.15, 0.08] }, head: { turn: [-0.4, -0.1, 0.1] }, armR: arm(0.5, -0.35), armL: arm(0.4, 0.45), hem: { bend: [0.15, 0, 0] }, mantle: { bend: [0.35, 0, 0.15] } }),
    hit1: R(0.94, -0.035, { chest: { turn: [-0.45, -0.2, 0.1] }, head: { turn: [-0.35, -0.15, 0.12] }, armR: arm(0.65, -0.4), armL: arm(0.55, 0.5), hem: { bend: [0.25, 0, 0] }, mantle: { bend: [0.5, 0, 0.2] } }),
    hit2: R(0.96, -0.015, { chest: { turn: [-0.15, -0.08, 0.04] }, head: { turn: [-0.1, -0.05, 0.05] }, armR: arm(0.25, -0.1), armL: arm(0.2, 0.15), hem: { bend: [-0.1, 0, 0] }, mantle: { bend: [0.2, 0, 0] } }),
    hit3: R(0.98, 0, { chest: { turn: [-0.04, 0, 0] }, mantle: { bend: [0.08, 0, 0] } }),

    // -- victory: a theatrical flourish to the house; near sleeve raised high, head tilted, mantle billowing --
    vicA: R(1.03, 0, { chest: { turn: [-0.12, -0.15, 0], squash: 1.02 }, head: { turn: [-0.2, -0.25, 0.18] },
      armR: arm(-2.6, -0.35, -0.3, 0.4), armL: arm(-0.5, 0.75, 0, -0.3), mantle: { bend: [[0.6, 0.1, 0], [0.3, 0, 0], [0.2, 0, 0]] }, hem: { bend: [-0.08, 0, 0.04] } }),
    vicB: R(1.0, 0, { chest: { turn: [-0.05, 0.05, 0] }, head: { turn: [-0.1, 0.1, -0.12] },
      armR: arm(-2.2, -0.6, -0.5, -0.3), armL: arm(-0.8, 0.9, 0.1, -0.4), mantle: { bend: [[0.3, -0.1, 0], [0.2, 0, 0], [0.4, 0, 0]] }, hem: { bend: [-0.02, 0, -0.04] } }),

    // ===== normals =====
    // 5L: near sleeve flick
    l0: R(1, -0.01, { chest: { turn: [-0.05, -0.15, 0] }, armR: arm(0.3, 0.2, -0.6), armL: arm(0.1, 0.1) }),
    l1: R(1, 0.03, { chest: { turn: [0.05, 0.2, 0] }, armR: arm(-0.5, 0.45, -0.8, -0.3), armL: arm(0.2, 0.15) }),
    lHit: lashL,
    l3: R(1, 0.06, { armR: arm(-1.15, 0.5, 0.0, -0.15), chest: { turn: [0.13, 0.4, 0] }, armL: arm(0.2, 0.15), mantle: { bend: [0.2, 0, 0] } }),
    l4: R(1, 0.02, { armR: arm(-0.4, 0.2), chest: { turn: [0.05, 0.12, 0] }, mantle: { bend: [0.15, 0, 0] } }),

    // 5M: far sleeve winds back, lashes across in front at head height
    m0: R(1, 0, { chest: { turn: [0, 0.25, 0] }, armL: arm(0.4, 0.3, -0.5), armR: arm(-0.2, -0.1) }),
    m1: R(0.97, -0.02, { chest: { turn: [-0.03, 0.35, 0] }, armL: arm(0.6, 0.5, -0.8, -0.2), armR: arm(-0.25, -0.15), mantle: { bend: [0.15, 0, 0] } }),
    m2: R(1, 0.02, { chest: { turn: [0.05, 0.05, 0] }, armL: arm(-0.5, 0.8, -0.6, -0.3), armR: arm(0.1, -0.15) }),
    mHit: lashM,
    m4: R(1, 0.05, { chest: { turn: [0.12, -0.3, 0] }, armL: arm(-1.0, 0.45, 0.3, 0.4), armR: arm(0.3, -0.2), mantle: { bend: [0.2, 0.1, 0] } }),
    m5: R(1, 0.02, { chest: { turn: [0.05, -0.12, 0] }, armL: arm(-0.5, 0.3), mantle: { bend: [0.12, 0, 0] } }),

    // 5H: the kick under the robe; the front panel flicks up
    h0: R(0.95, 0, { chest: { turn: [0.05, 0.1, 0] }, armR: arm(-0.2, -0.2), armL: arm(-0.2, 0.25) }),
    h1: R(1, 0, { legR: { turn: [-0.9, 0, 0.3], bend: [[0, 0, 0], [1.2, 0, 0]] }, footR: { turn: [-0.3, 0, 0] }, hem: { bend: [-0.5, 0, 0] },
      chest: { turn: [-0.1, 0.15, 0] }, armR: arm(-0.3, -0.4), armL: arm(-0.3, 0.5) }),
    h2: R(1, 0, { legR: { turn: [-1.25, 0, 0.4], bend: [[0, 0, 0], [1.5, 0, 0]] }, footR: { turn: [-0.2, 0, 0] }, hem: { bend: [-0.75, 0, 0] },
      chest: { turn: [-0.15, 0.2, 0] }, armR: arm(-0.35, -0.5), armL: arm(-0.35, 0.6) }),
    h3: R(1, 0.02, { legR: { turn: [-1.25, 0, 0.45], bend: [[0, 0, 0], [0.8, 0, 0]] }, footR: { turn: [0.2, 0, 0] }, hem: { bend: [-0.9, 0, 0] },
      chest: { turn: [-0.18, 0.2, 0] }, armR: arm(-0.35, -0.5), armL: arm(-0.3, 0.6) }),
    hHit: kickH,
    h5: R(1, 0.045, { legR: { turn: [-1.35, 0, 0.5], bend: [[0, 0, 0], [0.05, 0, 0]] }, footR: { turn: [0.55, 0, 0] }, hem: { bend: [-1.05, 0, 0] },
      chest: { turn: [-0.22, 0.2, 0] }, armR: arm(-0.35, -0.45), armL: arm(-0.3, 0.55), mantle: { bend: [0.25, 0, 0] } }),
    h6: R(1, 0.03, { legR: { turn: [-0.8, 0, 0.3], bend: [[0, 0, 0], [0.9, 0, 0]] }, footR: { turn: [-0.1, 0, 0] }, hem: { bend: [-0.6, 0, 0] },
      chest: { turn: [-0.1, 0.12, 0] }, armR: arm(-0.25, -0.3), armL: arm(-0.2, 0.4), mantle: { bend: [0.2, 0, 0] } }),
    h7: R(0.96, 0.01, { legR: { turn: [-0.25, 0, 0.1], bend: [[0, 0, 0], [0.4, 0, 0]] }, footR: { turn: [-0.15, 0, 0] }, hem: { bend: [-0.2, 0, 0] },
      chest: { turn: [0.0, 0.05, 0] }, armR: arm(-0.1, -0.1), armL: arm(-0.1, 0.15), mantle: { bend: [0.1, 0, 0] } }),

    // 5E: the mantle swung back and up, over the shoulder, cracked out straight in front
    e0: R(1, 0, { chest: { turn: [-0.1, -0.2, 0] }, mantle: { bend: bend3(0.6, 0.3, 0.2) }, armR: arm(0.2, -0.2), armL: arm(0.1, 0.2) }),
    e1: R(0.95, -0.03, { chest: { turn: [-0.15, -0.3, 0] }, head: { turn: [-0.1, 0, 0] }, mantle: { bend: bend3(1.4, 0.4, 0.3) }, armR: arm(0.3, -0.3), armL: arm(0.2, 0.3) }),
    e2: R(1, -0.01, { chest: { turn: [-0.1, -0.1, 0] }, head: { turn: [-0.15, 0, 0] }, mantle: { bend: bend3(2.3, 0.5, 0.4) }, armR: arm(0.3, -0.3), armL: arm(0.2, 0.3) }),
    e3: R(1, 0.04, { chest: { turn: [0.1, 0.25, 0] }, mantle: { bend: bend3(3.0, 0.4, 0.3) }, armR: arm(0.35, -0.25), armL: arm(0.2, 0.3) }),
    eHit: whipE,
    e5: R(1, 0.1, { mantle: { bend: bend3(3.8, 0.0, 0.15) }, chest: { turn: [0.27, 0.5, 0] }, armR: arm(0.4, -0.25), armL: arm(0.2, 0.35) }),
    e6: R(1, 0.08, { mantle: { bend: bend3(3.0, 0.4, 0.4) }, chest: { turn: [0.2, 0.35, 0] }, armR: arm(0.3, -0.2), armL: arm(0.15, 0.3) }),
    e7: R(1, 0.05, { mantle: { bend: bend3(0.6, 0.3, 0.2) }, chest: { turn: [0.1, 0.2, 0] }, armR: arm(0.15, -0.1), armL: arm(0.1, 0.15) }),
    e8: R(0.97, 0.02, { mantle: { bend: bend3(0.7, 0.2, 0.1) }, chest: { turn: [0.05, 0.08, 0] } }),

    // 2L: from the crouch, the near sleeve lashes low
    cl0: R(0.76, 0, { chest: { turn: [0.3, -0.15, 0] }, head: { turn: [-0.25, 0, 0] }, armR: arm(0.2, 0.2, -0.6), armL: arm(-0.3, -0.1, -0.5) }),
    cl1: R(0.76, 0.02, { chest: { turn: [0.4, 0.2, 0] }, head: { turn: [-0.3, 0.1, 0] }, armR: arm(-0.3, 0.4, -0.6, -0.2), armL: arm(-0.3, -0.1, -0.5) }),
    clHit: R(0.74, 0.08, { chest: { turn: [0.6, 0.4, 0] }, head: { turn: [-0.45, 0.1, 0] }, armR: arm(-0.75, 0.55, 0.1, 0.2), armL: arm(-0.2, 0.2, -0.4), mantle: { bend: [0.15, 0, 0] } }),
    cl3: R(0.75, 0.06, { chest: { turn: [0.55, 0.35, 0] }, head: { turn: [-0.4, 0.1, 0] }, armR: arm(-0.6, 0.5, 0.0, -0.1), armL: arm(-0.25, 0.1, -0.4) }),

    // 2H: from the crouch, the near leg sweeps out low under the lifted hem
    sw0: R(0.76, 0, { chest: { turn: [0.3, 0.1, 0] }, head: { turn: [-0.25, 0, 0] }, armR: arm(-0.3, -0.3, -0.5), armL: arm(-0.3, 0.3, -0.5) }),
    sw1: R(0.74, -0.02, { chest: { turn: [0.35, 0.15, 0] }, head: { turn: [-0.3, 0, 0] }, legR: { turn: [-0.9, 0, 0.3], bend: [[0, 0, 0], [1.4, 0, 0]] }, footR: { turn: [-0.2, 0, 0] },
      hem: { bend: [-0.5, 0, 0] }, armR: arm(-0.3, -0.45, -0.4), armL: arm(-0.3, 0.45, -0.4) }),
    sw3: R(0.74, 0.03, { chest: { turn: [0.25, 0.2, 0] }, head: { turn: [-0.25, 0, 0] }, legR: { turn: [-0.95, 0, 0.55], bend: [[0, 0, 0], [0.6, 0, 0]] }, footR: { turn: [0.1, 0, 0] },
      hem: { bend: [-0.9, 0, 0.6] }, armR: arm(-0.3, -0.5, -0.3), armL: arm(-0.3, 0.5, -0.3) }),
    swHit: R(0.74, 0.1, { chest: { turn: [0.15, 0.3, 0] }, head: { turn: [-0.2, 0.05, 0] }, legR: { turn: [-0.6, 0, 0.7], bend: [[0, 0, 0], [0.05, 0, 0]] }, footR: { turn: [0.15, 0, 0] },
      hem: { bend: [-1.1, 0, 0.8] }, armR: arm(-0.4, -0.55), armL: arm(-0.3, 0.6), mantle: { bend: [0.3, 0, 0] } }),
    sw5: R(0.74, 0.11, { chest: { turn: [0.15, 0.35, 0] }, head: { turn: [-0.2, 0.1, 0] }, legR: { turn: [-0.58, 0, 0.8], bend: [[0, 0, 0], [0.05, 0, 0]] }, footR: { turn: [0.15, 0, 0] },
      hem: { bend: [-1.1, 0, 0.85] }, armR: arm(-0.4, -0.55), armL: arm(-0.3, 0.6), mantle: { bend: [0.35, 0, 0] } }),
    sw6: R(0.75, 0.05, { chest: { turn: [0.25, 0.2, 0] }, head: { turn: [-0.2, 0.05, 0] }, legR: { turn: [-0.95, 0, 0.4], bend: [[0, 0, 0], [0.8, 0, 0]] }, footR: { turn: [0, 0, 0] },
      hem: { bend: [-0.6, 0, 0] }, armR: arm(-0.3, -0.3, -0.3), armL: arm(-0.3, 0.3, -0.3) }),

    // jL: in the air, the near sleeve lashes down and forward
    jl0: AIR(0.1, 0.8, { chest: { turn: [-0.05, -0.05, 0] }, armR: arm(-1.8, 0.3, -0.6), armL: arm(-0.5, 0.4), hem: { bend: [-0.3, 0, 0] }, mantle: { bend: [0.4, 0, 0] } }),
    jl1: AIR(0.1, 0.85, { chest: { turn: [-0.1, -0.1, 0] }, armR: arm(-2.3, 0.3, -0.4), armL: arm(-0.5, 0.4), hem: { bend: [-0.35, 0, 0] }, mantle: { bend: [0.45, 0, 0] } }),
    jlHit: AIR(0.1, 0.9, { chest: { turn: [0.3, 0.4, 0] }, head: { turn: [0.1, 0.1, 0] }, armR: arm(-0.95, 0.55, 0.1, 0.2), armL: arm(0.2, 0.3), hem: { bend: [-0.4, 0, 0] }, mantle: { bend: [0.6, 0, 0] } }),
    jl3: AIR(0.1, 0.9, { chest: { turn: [0.32, 0.4, 0] }, head: { turn: [0.1, 0.1, 0] }, armR: arm(-0.85, 0.5, 0.05, 0.1), armL: arm(0.2, 0.3), hem: { bend: [-0.4, 0, 0] }, mantle: { bend: [0.6, 0, 0] } }),
    jl4: AIR(0.1, 0.8, { chest: { turn: [0.1, 0.1, 0] }, armR: arm(-0.4, 0.3), armL: arm(-0.3, 0.3), hem: { bend: [-0.3, 0, 0] }, mantle: { bend: [0.45, 0, 0] } }),

    // jH: a diving kick, down and forward out of the flaring robe
    jh0: AIR(0.1, 0.8, { legR: { turn: [-1.1, 0, 0.3], bend: [[0, 0, 0], [1.6, 0, 0]] }, hem: { bend: [-0.6, 0, 0] }, chest: { turn: [-0.05, 0.1, 0] }, armR: arm(-0.6, -0.4), armL: arm(-0.6, 0.5), mantle: { bend: [0.5, 0, 0] } }),
    jh1: AIR(0.1, 0.9, { legR: { turn: [-1.45, 0, 0.35], bend: [[0, 0, 0], [1.9, 0, 0]] }, hem: { bend: [-0.75, 0, 0] }, chest: { turn: [-0.1, 0.1, 0] }, armR: arm(-0.9, -0.5), armL: arm(-0.9, 0.6), mantle: { bend: [0.6, 0, 0] } }),
    jh2: AIR(0.1, 0.9, { legR: { turn: [-1.1, 0, 0.45], bend: [[0, 0, 0], [1.0, 0, 0]] }, hem: { bend: [-0.85, 0, 0] }, chest: { turn: [-0.1, 0.15, 0] }, armR: arm(-0.9, -0.5), armL: arm(-0.9, 0.6), mantle: { bend: [0.6, 0, 0] } }),
    jhHit: AIR(0.1, 1.0, { legR: { turn: [-0.75, 0, 0.55], bend: [[0, 0, 0], [0.05, 0, 0]] }, footR: { turn: [0.4, 0, 0] }, hem: { bend: [-1.0, 0, 0] },
      chest: { turn: [-0.15, 0.2, 0] }, armR: arm(-0.4, -0.7), armL: arm(-0.5, 0.7), mantle: { bend: [0.8, 0, 0] } }),
    jh4: AIR(0.1, 1.0, { legR: { turn: [-0.7, 0, 0.55], bend: [[0, 0, 0], [0.05, 0, 0]] }, footR: { turn: [0.45, 0, 0] }, hem: { bend: [-1.0, 0, 0] },
      chest: { turn: [-0.15, 0.22, 0] }, armR: arm(-0.45, -0.7), armL: arm(-0.55, 0.7), mantle: { bend: [0.85, 0, 0] } }),
    jh5: AIR(0.1, 0.85, { legR: { turn: [-0.9, 0, 0.3], bend: [[0, 0, 0], [1.2, 0, 0]] }, hem: { bend: [-0.6, 0, 0] }, chest: { turn: [0.0, 0.1, 0] }, armR: arm(-0.7, -0.4), armL: arm(-0.7, 0.4), mantle: { bend: [0.6, 0, 0] } }),
    jh6: AIR(0.09, 0.7, { hem: { bend: [-0.4, 0, 0] }, armR: arm(-0.5, -0.3), armL: arm(-0.5, 0.3), mantle: { bend: [0.5, 0, 0] } }),

    // throw: the near sleeve seizes, both sleeves wrap, the mantle swirls, the foe is swung overhead and flung
    t0: R(1, 0.01, { chest: { turn: [0.1, 0.3, 0] }, armR: arm(-0.9, 0.5, -0.3), armL: arm(-0.6, 0.5) }),
    tGrab: R(1, 0.05, { chest: { turn: [0.15, 0.4, 0] }, armR: arm(-1.25, 0.5, 0.0, 0.3), armL: arm(-1.0, 0.7, 0, 0.2) }),
    tPull: R(0.97, 0.03, { chest: { turn: [0.05, 0.2, 0] }, armR: arm(-1.2, 0.25, -1.0, 0.3), armL: arm(-1.0, 0.5, -0.6), mantle: { bend: bend3(0.8, 0.2, 0.1) } }),
    tWrap: R(0.97, 0.02, { chest: { turn: [0.05, 0.1, 0] }, armR: arm(-1.3, 0.3, -0.9), armL: arm(-1.2, 0.5, -0.8), mantle: { bend: [[2.0, 0.3, 0], [0.5, 0, 0], [0.5, 0, 0]] } }),
    tTurn: R(1, 0, { chest: { turn: [0, -0.4, 0] }, head: { turn: [0, -0.15, 0] }, armR: arm(-1.4, 0.2, -0.8), armL: arm(-1.3, 0.4, -0.8), mantle: { bend: [[2.8, 0.4, 0], [0.6, 0, 0], [0.4, 0, 0]] }, hem: { bend: [-0.15, 0, 0.1] } }),
    tOver: R(1.04, 0.01, { chest: { turn: [-0.2, 0.3, 0], squash: 1.03 }, head: { turn: [-0.25, 0, 0] }, armR: arm(-2.3, 0.3, -0.3), armL: arm(-2.3, 0.4, -0.3), mantle: { bend: bend3(1.5, 0.4, 0.3) } }),
    tFling: R(0.95, 0.06, { chest: { turn: [0.3, 0.45, 0] }, head: { turn: [0.05, 0.1, 0] }, armR: arm(-1.0, 0.6, 0.1, 0.3), armL: arm(-1.0, 0.7, 0.1, 0.3), mantle: { bend: bend3(3.4, 0.1, 0.1) } }),
    tSet: R(0.97, 0.03, { chest: { turn: [0.15, 0.2, 0] }, armR: arm(-0.4, 0.2), armL: arm(-0.4, 0.3), mantle: { bend: bend3(1.0, 0.2, 0.1) } }),

    // ===== specials =====
    // Tattered Mantle: the mantle whirls over the head and lashes out flat at waist height, the farthest reach
    s0: R(1, -0.01, { chest: { turn: [-0.1, -0.4, 0] }, mantle: { bend: [[1.0, 0, 0.5], [0.3, 0, 0], [0.3, 0, 0]] }, armR: arm(-0.6, -0.6), armL: arm(-0.6, 0.6) }),
    s1: R(0.95, -0.03, { chest: { turn: [-0.15, -0.6, 0] }, head: { turn: [-0.1, 0.2, 0] }, mantle: { bend: [[1.3, 0, 0.4], [0.7, 0, 0.1], [0.6, 0, 0]] }, armR: arm(-0.9, -0.7), armL: arm(-0.9, 0.7) }),
    s2: R(1, -0.01, { chest: { turn: [-0.1, -0.3, 0] }, mantle: { bend: [[2.8, 0, 0.4], [0.5, 0, 0], [0.5, 0, 0]] }, armR: arm(-0.7, -0.6), armL: arm(-0.7, 0.6) }),
    s3: R(1, 0.05, { chest: { turn: [0.1, 0.2, 0] }, mantle: { bend: [[3.4, 0, 0.2], [0.3, 0, 0], [0.2, 0, 0]] }, armR: arm(0.2, -0.4), armL: arm(0.1, 0.4) }),
    sHit: R(0.97, 0.12, { chest: { turn: [0.35, 0.6, 0] }, head: { turn: [-0.15, -0.1, 0] }, mantle: { bend: bend3(4.05, -0.05, 0) }, armR: arm(0.5, -0.3), armL: arm(0.3, 0.4), hem: { bend: [0.2, 0, 0] } }),
    s5: R(0.97, 0.12, { chest: { turn: [0.36, 0.6, 0] }, head: { turn: [-0.15, -0.1, 0] }, mantle: { bend: [[4.0, 0, 0], [0.05, 0, 0.1], [0.1, 0, -0.1]] }, armR: arm(0.5, -0.3), armL: arm(0.3, 0.4), hem: { bend: [0.15, 0, 0] } }),
    s6: R(1, 0.09, { chest: { turn: [0.25, 0.4, 0] }, mantle: { bend: bend3(3.1, 0.4, 0.4) }, armR: arm(0.3, -0.2), armL: arm(0.2, 0.3) }),

    // The Yellow Sign: the near hand traces the sign in the air, then flings it down onto the floor ahead
    y0: R(1, 0, { chest: { turn: [0.0, 0.1, 0] }, head: { turn: [0.1, 0, 0] }, armR: arm(-1.6, 0.3, -0.8), armL: arm(-0.2, 0.2) }),
    y1: R(1.02, 0, { chest: { turn: [-0.05, 0.15, 0] }, head: { turn: [-0.05, 0.05, 0] }, armR: arm(-2.1, 0.0, -0.5, 0.2), armL: arm(-0.3, 0.3) }),
    y2: R(1.02, 0, { chest: { turn: [-0.05, 0.2, 0] }, head: { turn: [-0.1, 0.1, 0] }, armR: arm(-1.8, 0.6, -0.6, -0.3), armL: arm(-0.3, 0.3), mantle: { bend: [0.2, 0, 0] } }),
    y3: R(1.03, 0, { chest: { turn: [-0.1, 0.25, 0] }, head: { turn: [-0.15, 0.1, 0] }, armR: arm(-2.3, 0.4, -0.3), armL: arm(-0.3, 0.4), mantle: { bend: [0.3, 0, 0] } }),
    ySign: R(0.92, 0.04, { chest: { turn: [0.35, 0.35, 0] }, head: { turn: [0.3, 0.05, 0] }, armR: arm(-0.75, 0.5, 0.0, -0.3), armL: arm(0.3, 0.3), mantle: { bend: [0.35, 0, 0] } }),
    y5: R(0.92, 0.04, { chest: { turn: [0.37, 0.35, 0] }, head: { turn: [0.32, 0.05, 0] }, armR: arm(-0.72, 0.5, 0.0, -0.35), armL: arm(0.3, 0.3), mantle: { bend: [0.25, 0, 0] } }),
    y7: R(0.96, 0.02, { chest: { turn: [0.15, 0.15, 0] }, head: { turn: [0.1, 0, 0] }, armR: arm(-0.4, 0.3), armL: arm(0.1, 0.15), mantle: { bend: [0.15, 0, 0] } }),

    // Mist of Hali: the sleeves gather to the chest (breathing in), then sweep open forward, exhaling the mist
    mi0: R(0.9, 0, { chest: { turn: [0.25, 0, 0] }, head: { turn: [0.2, 0, 0] }, armR: arm(-1.3, 0.1, -1.4), armL: arm(-1.3, 0.2, -1.4) }),
    mi1: R(0.84, 0, { chest: { turn: [0.32, 0, 0], squash: 0.97 }, head: { turn: [0.28, 0, 0] }, armR: arm(-1.35, 0.1, -1.5), armL: arm(-1.35, 0.2, -1.5) }),
    mi3: R(1.03, 0, { chest: { turn: [-0.1, 0.05, 0], squash: 1.02 }, head: { turn: [-0.15, 0, 0] }, armR: arm(-1.6, 0.2, -1.0), armL: arm(-1.6, 0.3, -1.0), mantle: { bend: [0.2, 0, 0] } }),
    miCast: R(1, 0.04, { chest: { turn: [0.1, 0.1, 0] }, head: { turn: [-0.05, 0, 0] }, armR: arm(-1.2, 0.4, 0.2, 0.2), armL: arm(-1.1, 0.9, 0.2, 0.2), mantle: { bend: [0.45, 0, 0] }, hem: { bend: [-0.1, 0, 0] } }),
    mi5: R(1, 0.05, { chest: { turn: [0.12, 0.12, 0] }, head: { turn: [-0.05, 0, 0] }, armR: arm(-1.15, 0.5, 0.25, 0.25), armL: arm(-1.05, 1.0, 0.25, 0.25), mantle: { bend: [0.5, 0, 0] }, hem: { bend: [-0.12, 0, 0] } }),
    mi7: R(0.97, 0.02, { chest: { turn: [0.05, 0.05, 0] }, armR: arm(-0.5, 0.2), armL: arm(-0.5, 0.4), mantle: { bend: [0.25, 0, 0] } }),

    // Madness, Have You Seen the Yellow Sign?: arms thrown wide baring the sign, coils, the mantle cracks forward
    md0: R(1.02, 0, { chest: { turn: [-0.15, -0.2, 0] }, head: { turn: [-0.2, 0, 0.12] }, armR: arm(-1.3, -0.9), armL: arm(-1.3, 0.9), mantle: { bend: [0.2, 0, 0] } }),
    md1: R(1.05, 0, { chest: { turn: [-0.22, -0.3, 0], squash: 1.03 }, head: { turn: [-0.3, -0.1, 0.18] }, armR: arm(-1.8, -1.15, 0, -0.3), armL: arm(-1.8, 1.15, 0, -0.3), mantle: { bend: [0.35, 0, 0] }, hem: { bend: [-0.1, 0, 0] } }),
    md2: R(1.05, 0, { chest: { turn: [-0.24, -0.3, 0], squash: 1.04 }, head: { turn: [-0.3, -0.12, 0.25] }, armR: arm(-1.85, -1.2, 0, -0.4), armL: arm(-1.85, 1.2, 0, -0.4), mantle: { bend: [0.4, 0.1, 0] }, hem: { bend: [-0.12, 0, 0] } }),
    md4: R(0.9, -0.03, { chest: { turn: [0.2, -0.3, 0] }, head: { turn: [0.1, 0, 0.1] }, armR: arm(-1.0, -0.9), armL: arm(-1.0, 0.9), mantle: { bend: bend3(0.9, 0.3, 0.3) } }),
    md5: R(0.88, -0.04, { chest: { turn: [0.22, -0.35, 0] }, head: { turn: [0.12, 0, 0.1] }, armR: arm(-1.0, -0.95), armL: arm(-1.0, 0.95), mantle: { bend: bend3(1.3, 0.7, 0.6) } }),
    mdHit: R(1, 0.08, { chest: { turn: [0.15, 0.35, 0] }, head: { turn: [-0.1, 0, 0] }, armR: arm(-1.3, -1.1), armL: arm(-1.3, 1.1), mantle: { bend: bend3(3.7, -0.05, 0) } }),
    md7: R(1, 0.08, { chest: { turn: [0.17, 0.35, 0] }, head: { turn: [-0.08, 0, 0.05] }, armR: arm(-1.25, -1.1), armL: arm(-1.25, 1.1), mantle: { bend: [[3.65, 0, 0], [0.05, 0, 0.1], [0.1, 0, -0.1]] } }),
    md9: R(0.97, 0.04, { chest: { turn: [0.1, 0.15, 0] }, armR: arm(-0.6, -0.5), armL: arm(-0.6, 0.5), mantle: { bend: bend3(0.5, 0.3, 0.3) } }),

    // ===== wide =====
    // knockdown: flung back onto his back (falls to the screen's left, about the feet)
    kd0: R(0.97, -0.02, { chest: { turn: [-0.45, -0.2, 0.1] }, head: { turn: [-0.45, -0.1, 0.1] }, armR: arm(-0.8, -0.5), armL: arm(-0.8, 0.6), hem: { bend: [0.2, 0, 0] }, mantle: { bend: [0.5, 0, 0] } }),
    kd1: { body: { turn: [-0.45, 0, 0], move: [0, 0.06, -0.04] }, chest: { turn: [-0.3, -0.15, 0.1] }, head: { turn: [-0.3, 0, 0.1] }, armR: arm(-1.2, -0.6), armL: arm(-1.2, 0.7),
      legR: { turn: [-0.3, 0, 0], bend: [[-0.3, 0, 0], [0.6, 0, 0]] }, legL: { turn: [-0.5, 0, 0], bend: [[-0.3, 0, 0], [0.6, 0, 0]] }, hem: { bend: [-0.3, 0, 0] }, mantle: { bend: [-0.3, 0, 0] } },
    kd2: { body: { turn: [-0.95, 0, 0], move: [0, 0.2, -0.08] }, chest: { turn: [-0.2, -0.1, 0.1] }, head: { turn: [-0.15, 0, 0.1] }, armR: arm(-1.6, -0.5), armL: arm(-1.6, 0.6),
      legR: { turn: [-0.6, 0, 0], bend: [[-0.4, 0, 0], [0.8, 0, 0]] }, legL: { turn: [-0.8, 0, 0], bend: [[-0.4, 0, 0], [0.8, 0, 0]] }, footR: { turn: [0.3, 0, 0] }, footL: { turn: [0.3, 0, 0] }, hem: { bend: [-0.5, 0, 0] }, mantle: { bend: [-0.6, 0, 0] } },
    kd3: { body: { turn: [-1.35, 0, 0], move: [0, 0.3, -0.1] }, chest: { turn: [-0.1, -0.05, 0.05] }, head: { turn: [0.0, 0, 0.1] }, armR: arm(-1.4, -0.6), armL: arm(-1.4, 0.7),
      legR: { turn: [-0.7, 0, 0], bend: [[-0.4, 0, 0], [0.9, 0, 0]] }, legL: { turn: [-0.9, 0, 0], bend: [[-0.4, 0, 0], [0.9, 0, 0]] }, footR: { turn: [0.3, 0, 0] }, footL: { turn: [0.3, 0, 0] }, hem: { bend: [-0.6, 0, 0] }, mantle: { bend: [-0.8, 0, 0] } },
    kdImpact: { body: { turn: [-1.55, 0, 0], move: [0, 0.3, -0.12], squash: 0.95 }, chest: { turn: [0.1, 0, 0], squash: 0.9 }, head: { turn: [0.15, 0, 0.1] }, armR: arm(-0.5, -0.8), armL: arm(-0.4, 0.9),
      legR: { turn: [-0.9, 0, 0], bend: [[-0.3, 0, 0], [0.7, 0, 0]] }, legL: { turn: [-1.1, 0, 0], bend: [[-0.3, 0, 0], [0.7, 0, 0]] }, footR: { turn: [0.2, 0, 0] }, footL: { turn: [0.2, 0, 0] }, hem: { bend: [-0.4, 0, 0] }, mantle: { bend: [-1.0, 0, 0] } },
    kdBounce: { body: { turn: [-1.42, 0, 0], move: [0, 0.36, -0.12] }, chest: { turn: [-0.1, 0, 0] }, head: { turn: [-0.1, 0, 0.15] }, armR: arm(-0.7, -0.7), armL: arm(-0.6, 0.8),
      legR: { turn: [-0.6, 0, 0], bend: [[-0.4, 0, 0], [0.9, 0, 0]] }, legL: { turn: [-0.8, 0, 0], bend: [[-0.4, 0, 0], [0.9, 0, 0]] }, footR: { turn: [0.3, 0, 0] }, footL: { turn: [0.3, 0, 0] }, hem: { bend: [-0.6, 0, 0] }, mantle: { bend: [-0.9, 0, 0] } },
    kdLie: { body: { turn: [-1.55, 0, 0], move: [0, 0.3, -0.12] }, chest: { turn: [0.05, 0, 0] }, head: { turn: [0.1, 0.1, 0.2] }, armR: arm(-0.55, -0.85), armL: arm(-0.45, 0.95),
      legR: { turn: [-0.75, 0, 0], bend: [[-0.5, 0, 0], [1.0, 0, 0]] }, legL: { turn: [-0.95, 0, 0], bend: [[-0.5, 0, 0], [1.0, 0, 0]] }, footR: { turn: [0.3, 0, 0] }, footL: { turn: [0.3, 0, 0] }, hem: { bend: [-0.3, 0, 0] }, mantle: { bend: [-1.0, 0, 0] } },

    // horror, Carcosa: rises tall, gathers the sleeves to the mask, reaches far with the open near hand; then bows
    hr0: R(1.04, 0, { chest: { turn: [-0.15, 0, 0], squash: 1.02 }, head: { turn: [-0.2, 0, 0] }, armR: arm(-0.8, -0.6), armL: arm(-0.8, 0.6), mantle: { bend: [0.3, 0, 0] } }),
    hr1: R(1.06, 0, { chest: { turn: [-0.25, 0, 0], squash: 1.04 }, head: { turn: [-0.3, 0, 0] }, armR: arm(-2.0, -0.8), armL: arm(-2.0, 0.8), mantle: { bend: [0.5, 0, 0] }, hem: { bend: [-0.08, 0, 0] } }),
    hrGather: R(0.9, 0, { chest: { turn: [0.3, 0.05, 0], squash: 0.97 }, head: { turn: [0.3, 0, 0] }, armR: arm(-1.7, 0.3, -1.4), armL: arm(-1.6, -0.3, -1.4), mantle: { bend: [0.1, 0, 0] } }),
    hrGather2: R(0.87, 0, { chest: { turn: [0.36, 0.05, 0], squash: 0.95 }, head: { turn: [0.38, 0, 0.05] }, armR: arm(-1.75, 0.3, -1.5), armL: arm(-1.65, -0.3, -1.5), mantle: { bend: [0.1, 0, 0] } }),
    hrSnap: R(1.02, 0, { chest: { turn: [-0.15, 0.15, 0], squash: 1.02 }, head: { turn: [-0.35, 0.1, 0] }, armR: arm(-1.0, -0.4, -0.4), armL: arm(-1.0, 0.5, -0.4), mantle: { bend: [0.6, 0, 0] } }),
    hrReach: R(1, 0.14, { chest: { turn: [0.25, 0.6, 0] }, head: { turn: [-0.15, 0.05, 0] }, armR: arm(-1.45, 0.5, 0.15, -0.5), armL: arm(0.6, 0.4), mantle: { bend: bend3(0.6, 0.3, 0.3) } }),
    hr8: R(1, 0.14, { chest: { turn: [0.27, 0.6, 0] }, head: { turn: [-0.13, 0.05, 0] }, armR: arm(-1.42, 0.5, 0.15, -0.6), armL: arm(0.6, 0.4), mantle: { bend: bend3(0.55, 0.3, 0.3) } }),
    bow: R(0.9, 0.02, { chest: { turn: [0.75, 0.1, 0] }, head: { turn: [0.3, 0, 0] }, armR: arm(-1.0, 0.8, -1.2), armL: arm(0.7, 0.6), mantle: { bend: [0.5, 0, 0] }, hem: { bend: [-0.1, 0, 0] } }),
    bowDeep: R(0.88, 0.02, { chest: { turn: [0.85, 0.1, 0] }, head: { turn: [0.35, 0, 0] }, armR: arm(-1.0, 0.85, -1.3), armL: arm(0.8, 0.65), mantle: { bend: [0.6, 0, 0] }, hem: { bend: [-0.1, 0, 0] } }),
    bowUp: R(0.96, 0.01, { chest: { turn: [0.3, 0.05, 0] }, head: { turn: [0.1, 0, 0] }, armR: arm(-0.4, 0.3, -0.4), armL: arm(0.3, 0.3), mantle: { bend: [0.3, 0, 0] } }),

    // intro: still, head bowed, sleeves folded; the mask lifts; the arms open; a courtly flourish; the stance
    in0: R(0.98, 0, { chest: { turn: [0.15, 0, 0] }, head: { turn: [0.4, 0, 0] }, armR: arm(-0.55, 0.45, -1.3), armL: arm(-0.5, -0.25, -1.3), mantle: { bend: [0.05, 0, 0] } }),
    in1: R(0.98, 0, { chest: { turn: [0.15, 0, 0], squash: 1.01 }, head: { turn: [0.38, 0.03, 0] }, armR: arm(-0.55, 0.45, -1.3), armL: arm(-0.5, -0.25, -1.3), mantle: { bend: [0.08, 0, 0] } }),
    inLift: R(1, 0, { chest: { turn: [0.05, 0, 0] }, head: { turn: [-0.1, -0.1, 0.05] }, armR: arm(-0.6, 0.45, -1.2), armL: arm(-0.55, -0.25, -1.2), mantle: { bend: [0.1, 0, 0] } }),
    inOpen: R(1.04, 0, { chest: { turn: [-0.15, -0.1, 0], squash: 1.02 }, head: { turn: [-0.2, 0, 0] }, armR: arm(-1.3, -1.0), armL: arm(-1.3, 1.0), mantle: { bend: bend3(0.7, 0.4, 0.4) }, hem: { bend: [-0.1, 0, 0] } }),
    inFlourish: R(0.94, 0.01, { chest: { turn: [0.35, 0.2, 0] }, head: { turn: [0.2, 0.05, 0] }, armR: arm(-0.8, -0.6, -0.4, 0.5), armL: arm(0.4, 0.5), mantle: { bend: [0.6, 0, 0] } }),
    inBow: R(0.9, 0.01, { chest: { turn: [0.5, 0.2, 0] }, head: { turn: [0.3, 0.05, 0] }, armR: arm(-0.6, -0.5, -0.5, 0.6), armL: arm(0.5, 0.55), mantle: { bend: [0.6, 0, 0] } }),
    inSettle: R(0.97, 0, { chest: { turn: [0.05, 0, 0] }, head: { turn: [0.02, 0, 0] }, mantle: { bend: [0.1, 0, 0] } }),
  };

  // The mantle hangs swung a little behind the robe (y -0.4) whenever it isn't whipping: it keeps the train in the
  // silhouette but narrows every frame (sprite memory). Whip poses (first bone bent past 1.5) keep their calibration.
  poses.stance = {};
  for (const pose of Object.values(poses)) {
    const b = pose.mantle?.bend, b0 = Array.isArray(b?.[0]) ? b[0][0] : (b?.[0] ?? 0);   // first bone, or the whole spread bend
    if (b0 > 1.5) continue;
    const t = pose.mantle?.turn ?? [0, 0, 0];
    pose.mantle = { ...(pose.mantle || {}), turn: [t[0], t[1] - 0.4, t[2]] };
  }

  // Clips. Keys are [frame, pose, ease]; on twos at 12 fps unless fps says otherwise. Frame counts per the contract
  // (design/clips/king.md); a one-shot's last key frame is its frame count - 1.
  const S = 'step';
  const clips = {
    // ---- G1 core ----
    idle: { loop: true, fps: 8, keys: [[0, 'stance'], [9, 'breathe'], [12, 'breathe'], [20, 'stance']] },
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
    throw: { keys: [[0, 't0', S], [1, 'tGrab'], [2, 'tGrab', S], [3, 'tPull', S], [4, 'tWrap', S], [5, 'tTurn', S], [6, 'tOver', S], [7, 'tFling', S], [8, 'tSet', S], [9, 'landSettle']] },

    // ---- G3 specials + madness ----
    special1: { keys: [[0, 's0', S], [1, 's1', S], [2, 's2', S], [3, 's3', S], [4, 'sHit', S], [5, 's5', S], [6, 's6', S], [7, 'e7', S], [8, 'e8', S], [9, 'breathe']] },
    special2: { keys: [[0, 'y0', S], [1, 'y1', S], [2, 'y2', S], [3, 'y3', S], [4, 'ySign', S], [5, 'y5'], [6, 'y5', S], [7, 'y7', S], [8, 'landSettle', S], [9, 'breathe']] },
    special3: { keys: [[0, 'mi0', S], [1, 'mi1'], [2, 'mi1', S], [3, 'mi3', S], [4, 'miCast', S], [5, 'mi5', S], [6, 'mi5', S], [7, 'mi7', S], [8, 'landSettle', S], [9, 'breathe']] },
    madness: { keys: [[0, 'md0', S], [1, 'md1', S], [2, 'md2'], [3, 'md2', S], [4, 'md4', S], [5, 'md5', S], [6, 'mdHit', S], [7, 'md7', S], [8, 'md7', S], [9, 'md9', S], [10, 'landSettle', S], [11, 'breathe']] },

    // ---- G4 wide ----
    knockdown: { keys: [[0, 'kd0', S], [1, 'kd1', S], [2, 'kd2', S], [3, 'kd3', S], [4, 'kdImpact', S], [5, 'kdBounce', S], [6, 'kdImpact', S], [7, 'kdLie'], [9, 'kdLie']] },
    horror: { keys: [[0, 'hr0', S], [1, 'hr1', S], [2, 'hrGather', S], [3, 'hrGather2'], [4, 'hrGather2', S], [5, 'hrSnap', S], [6, 'hrReach', S], [7, 'hr8'], [8, 'hr8', S], [9, 'bow', S], [10, 'bowDeep', S], [11, 'bowUp']] },
    intro: { keys: [[0, 'in0'], [3, 'in1'], [4, 'in0', S], [5, 'in0'], [9, 'inLift'], [11, 'inOpen', 'back'], [13, 'inOpen'], [15, 'inFlourish'], [17, 'inBow'], [19, 'inFlourish'], [21, 'inSettle']] },
  };

  // calibration poses while keying (empty when delivered)
  const TEST = [
  ];
  TEST.forEach((t, k) => { poses[`zz${k}`] = t; });
  if (TEST.length) clips.zz = { ease: 'step', keys: TEST.map((t, k) => [k, `zz${k}`]) };
  return { poses, clips };
}
