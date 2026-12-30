// "The Shoggoth in clay: a grounded, wide, bottom-heavy dome of glossy black-teal protoplasm with no legs, many
//  pale-green bead eyes, two small toothed mouths and one raised pseudopod, ready to lunge; 1.7 m."
// Eldritch Clayhem fighter. Strikers: L small pseudopod, M big pseudopod, H whole-body slam (dome), E eye-studded
// spike. Main pseudopods on its own right (-X), the near side in the game's sprites.
import { blob, blobPoses } from './lib/blob.js';

export const meta = { name: 'shoggoth', reference: '../../design/mockups/shoggoth.png', light: 'studio', backdrop: 0xeedcc0 };

export function build({ sd, op, piece, bead, root, onSurface }) {
  const B = blob({ sd, op, piece, bead, onSurface });
  const TEAL = 0x2e4449, SKIRT = 0x2b2d40, PURPLE = 0x48386a, EYE = 0xc4eaa0, TOOTH = 0xeadcb0, MAW = 0x3e1a32;
  const MAT = { detail: 1.6, prints: 0.8, shine: 0.5, scale: 5, wax: 0.5, tint: 0.8 };
  const FOLD = { ...MAT, shine: 0.55, tint: 1 }, EYEMAT = { detail: 0.4, prints: 0.1, shine: 0.95, scale: 5, wax: 0.3, tint: 0.2 };
  const above = (y) => sd.box(0, y + 1, 0, 2, 1, 2, 0.001);

  // ---- body: the puddle skirt, pivot at the floor (squashes) ----
  const body = root.part('body', { turn: [0, -0.6, 0] });   // game staging: ~34 deg toward the sprite camera
  const lobes = [];
  for (let i = 0; i < 9; i++) {
    const a = i * 2 * Math.PI / 9 + 0.3 * Math.sin(i * 2.3), rr = 0.64 + 0.06 * Math.sin(i * 1.7);
    lobes.push(op.move(op.rotateY(sd.ellipsoid(0, 0, 0, 0.22 + 0.04 * Math.cos(i), 0.11, 0.14), a), Math.sin(a) * rr, 0.03, Math.cos(a) * rr));
  }
  const skirt = op.intersect(op.blend(0.06, sd.ellipsoid(0, 0.02, 0, 0.74, 0.17, 0.7), ...lobes), above(0));
  body.add(piece(skirt, SKIRT, { seed: 11, detail: 20, floor: 0, lumps: 1.1, material: MAT }));
  body.attach('Core', [0, 0.3, 0.05]);

  // ---- dome: the bending upper mass (H striker: the whole-body slam). Pivot below the floor so its bones
  //      run up through the mass; bend bones 1 and 2. ----
  const dome = body.part('dome', { at: [0, -0.2, 0] }).bend({ bones: 3 });
  const core = op.blend(0.1,
    sd.ellipsoid(0, 0.08, 0, 0.6, 0.58, 0.57),
    sd.ellipsoid(-0.2, 0.28, 0.12, 0.34, 0.3, 0.34),
    sd.ellipsoid(0.22, 0.24, -0.12, 0.32, 0.28, 0.32),
    sd.ellipsoid(0.02, 0.44, 0.02, 0.32, 0.24, 0.3));
  const DC = [0, 0.25, 0];
  // thick rolls of ooze coiled round the pile, as in the concept
  const rolls = [];
  for (const [a0, a1, up, r, sink] of [[-2.9, -0.2, -0.32, 0.09, 0.025], [0.3, 2.9, -0.3, 0.085, 0.025], [-1.9, 0.4, 0.12, 0.075, 0.02], [1.0, 3.6, 0.18, 0.075, 0.02], [-1.2, 1.4, 0.7, 0.065, 0.018], [2.2, 4.4, 0.85, 0.06, 0.018]]) {
    rolls.push(B.fold(core, DC, B.ring(a0, a1, 7, up), r, r * 0.7, sink));
  }
  const mass = op.intersect(op.blend(0.022, core, ...rolls), above(0.03));
  const domeEyes = [];
  const yawEyes = [
    // [yaw (0 = +Z, -pi/2 = -X), up, radius, clay?]: beads on the near (-X) side and the front, clay balls behind
    [-1.0, 0.02, 0.08], [-1.5, 0.5, 0.065], [-1.85, -0.12, 0.085], [-2.3, 0.35, 0.055, 1], [-0.55, 0.75, 0.045, 1],
    [-2.75, -0.05, 0.06, 1], [-1.2, 1.05, 0.045, 1], [-2.0, 0.95, 0.04, 1], [-0.72, -0.3, 0.05, 1],
    [-1.45, -0.32, 0.035, 1], [-2.4, -0.3, 0.04, 1], [-1.65, 0.2, 0.03, 1], [-2.0, 0.55, 0.03, 1],
    [3.0, 0.4, 0.06, 1], [2.4, -0.1, 0.07, 1], [1.4, 0.05, 0.07, 1],
    [0.65, -0.22, 0.05, 1], [0.3, 1.4, 0.04, 1], [-0.3, -0.33, 0.04, 1],
  ];
  for (const [a, up, r, c] of yawEyes) domeEyes.push([[Math.sin(a), up, Math.cos(a)], r, c]);
  const dEyed = B.eyed(mass, DC, domeEyes, { colour: EYE });
  dome.add(piece(dEyed.shape, TEAL, { seed: 31, detail: 25, lumps: 0.9, dents: 1.5, material: MAT }), ...dEyed.beads);
  dome.add(piece(dEyed.balls, EYE, { seed: 32, detail: 42, lumps: 0, dents: 0, ao: 0.4, material: EYEMAT }));
  dome.attach('Head', [0, 0.72, 0.02]);
  dome.attach('Strike_H', [-0.12, 0.56, 0.42]);

  // ---- head: a bulge of protoplasm on the front, two toothed mouths and the biggest eyes ----
  const head = dome.part('head', { at: [0, 0.36, 0.4] });
  let lobe = op.blend(0.05,
    sd.ellipsoid(-0.2, 0.36, 0.44, 0.2, 0.14, 0.14),
    sd.ellipsoid(0.12, 0.4, 0.46, 0.18, 0.13, 0.13),
    sd.ellipsoid(-0.04, 0.5, 0.4, 0.16, 0.11, 0.12));
  const HC = [-0.04, 0.4, 0.42];
  const mouths = [[[-0.85, -0.1, 0.55], [-0.25, 0.36, 0.44]], [[0.45, -0.05, 0.9], [0.12, 0.4, 0.46]]];
  const mouthPts = mouths.map(([d, c]) => onSurface(lobe, c, B.norm(d), 0));
  for (const [i, p] of mouthPts.entries()) {
    const n = B.norm(mouths[i][0]);
    lobe = op.carve(0.012, lobe, sd.ellipsoid(...B.add(p, n, 0.012), 0.075, 0.045, 0.075));
  }
  const hEyed = B.eyed(lobe, HC, [[[-0.35, 0.8, 1], 0.06], [[0.3, 0.45, 1], 0.045], [[0.1, 1, 0.5], 0.035]], { colour: EYE, isEye: true });
  head.add(piece(hEyed.shape, TEAL, { seed: 51, detail: 32, lumps: 0.6, dents: 0.8, material: MAT }), ...hEyed.beads);
  for (const [i, p] of mouthPts.entries()) {
    const n = B.norm(mouths[i][0]);
    head.add(piece(sd.ellipsoid(...B.add(p, n, -0.02), 0.068, 0.04, 0.068), MAW, { seed: 60 + i, detail: 70, lumps: 0.3, dents: 0, material: { ...MAT, shine: 0.6 } }));
    // teeth: a top row and a bottom row of little fangs
    const side = B.norm([n[2], 0, -n[0]]);
    const teeth = [];
    for (let t = -2; t <= 2; t++) {
      const top = B.add(B.add(p, side, t * 0.024), [0, 1, 0], 0.036);
      teeth.push(sd.capsule(B.add(top, n, -0.008), B.add(B.add(top, n, -0.004), [0, 1, 0], -0.032), 0.012, 0.006));
      if (Math.abs(t) < 2) {
        const bot = B.add(B.add(p, side, t * 0.028 + 0.01), [0, 1, 0], -0.036);
        teeth.push(sd.capsule(B.add(bot, n, -0.008), B.add(B.add(bot, n, -0.004), [0, 1, 0], 0.026), 0.011, 0.006));
      }
    }
    head.add(piece(op.union(...teeth), TOOTH, { seed: 70 + i, detail: 90, lumps: 0.2, dents: 0, material: { ...MAT, shine: 0.4, tint: 0.3 } }));
  }

  // ---- podBig (M striker): the raised pseudopod on its own right (-X), reared up like a cobra ----
  const pbAt = [-0.36, 0.46, 0.16];
  const podBig = dome.part('podBig', { at: pbAt, turn: [0.3, 0, 0.12] }).bend({ bones: 3 });
  const pbPath = [[-0.3, 0.4, 0.12], [-0.38, 0.56, 0.16], [-0.42, 0.72, 0.16], [-0.42, 0.88, 0.14], [-0.38, 1.02, 0.17], [-0.33, 1.1, 0.24]];
  const pbShape = B.pseudopod(pbPath, 0.105, 0.07, { knob: 1.45 });
  const pbEyed = B.eyed(pbShape, [-0.4, 0.8, 0.15], [[[0, 0.3, 1], 0.03, 1], [[-1, 0.4, 0.3], 0.04], [[-1, -0.3, 0.6], 0.028, 1], [[0.2, 1, 0.5], 0.032, 1]], { colour: EYE });
  podBig.add(piece(pbEyed.shape, TEAL, { seed: 81, detail: 30, lumps: 0.8, material: MAT }), ...pbEyed.beads);
  podBig.add(piece(pbEyed.balls, EYE, { seed: 83, detail: 70, lumps: 0, dents: 0, ao: 0.4, material: EYEMAT }));
  podBig.add(piece(B.fold(pbShape, [-0.41, 0.66, 0.16], [[-1, 0.3, 0.2], [-0.7, 0.5, 0.7], [0, 0.6, 1], [0.7, 0.7, 0.6]], 0.026, 0.02, 0.008), PURPLE, { seed: 82, detail: 64, material: FOLD }));
  podBig.attach('Strike_M', [-0.33, 1.15, 0.27]);

  // ---- podSmall (L striker): a low pseudopod at its front right, coiled forward along the floor ----
  const psAt = [-0.4, 0.26, 0.3];
  const podSmall = dome.part('podSmall', { at: psAt }).bend({ bones: 3 });
  const psPath = [[-0.36, 0.3, 0.22], [-0.46, 0.24, 0.38], [-0.52, 0.18, 0.52], [-0.52, 0.15, 0.64], [-0.47, 0.16, 0.73]];
  const psShape = B.pseudopod(psPath, 0.07, 0.048, { knob: 1.4, k: 0.015 });
  const psEyed = B.eyed(psShape, [-0.5, 0.2, 0.5], [[[-1, 0.5, 0.2], 0.028, 1], [[-0.2, 1, 0.6], 0.022, 1]], { colour: EYE, k: 0.01 });
  podSmall.add(piece(psEyed.shape, TEAL, { seed: 91, detail: 42, lumps: 0.8, material: MAT }));
  podSmall.add(piece(psEyed.balls, EYE, { seed: 92, detail: 80, lumps: 0, dents: 0, ao: 0.4, material: EYEMAT }));
  podSmall.attach('Strike_L', [-0.46, 0.17, 0.78]);

  // ---- spike (E striker): an eye-studded spike lying back along the top of the mass; it whips over the top ----
  const spAt = [0.06, 0.64, 0.02];
  const spike = dome.part('spike', { at: spAt }).bend({ bones: 3 });
  const spTip = [0.09, 0.58, -0.66];
  let spShape = sd.coil([[0.06, 0.66, 0.06], [0.07, 0.72, -0.18], [0.08, 0.68, -0.42], spTip], 0.11, 0.018);
  const spEyes = [];
  for (const [t, up, side, r] of [[0.12, 1, -0.4, 0.034], [0.32, 1, 0.3, 0.03], [0.5, 1, -0.5, 0.025], [0.68, 1, 0.2, 0.02], [0.22, 0.3, -1, 0.032], [0.45, 0.2, -1, 0.026], [0.4, 0.1, 1, 0.024]]) {
    const c = [0.07, 0.7 - 0.1 * t * t, 0.06 - 0.7 * t];
    spEyes.push(B.eye(spShape, c, [side, up, 0], r, { colour: EYE, clay: true }));
  }
  spShape = op.carve(0.006, op.blend(0.012, spShape, ...spEyes.map((e) => e.lump)), op.union(...spEyes.map((e) => e.socket)));
  spike.add(piece(spShape, TEAL, { seed: 101, detail: 40, lumps: 0.6, dents: 0.8, material: MAT }));
  spike.add(piece(op.union(...spEyes.map((e) => e.ball)), EYE, { seed: 102, detail: 64, lumps: 0, dents: 0, ao: 0.4, material: EYEMAT }));
  spike.attach('Strike_E', spTip);

  // ---- poses ----
  // Clip contract: design/clips/shoggoth.md. Directions, with body's staging turn of -0.6 about y:
  //   F(a): a dome-bone lean along the screen (+ forward, toward the foe); C(a): toward the sprite camera.
  //   A body `move: [0, 0, z]` is in world space: a lunge straight along the screen.
  //   Body squash only stretches the skirt; the dome's pivot sits below the floor, so mk() moves the dome
  //   by y (net, in model units) and cancels the squash's own shift of that pivot.
  const F = (a) => [a * 0.825, 0, -a * 0.565], C = (a) => [a * 0.565, 0, a * 0.825];
  const V = (...vs) => vs.reduce((p, v) => [p[0] + v[0], p[1] + v[1], p[2] + v[2]], [0, 0, 0]);
  const mk = ({ s = 1, y = 0, z = 0, lean = [0, 0], cam = [0, 0], big, small, spike, head }) => {
    const p = {
      body: { squash: s, move: [0, 0, z] },
      dome: { move: [0, y + 0.2 * (s - 1), 0], bend: [[0, 0, 0], V(F(lean[0]), C(cam[0])), V(F(lean[1]), C(cam[1]))] },
    };
    if (big) p.podBig = big;
    // the small pseudopod lies along the floor: lift it as the dome leans forward or sinks, so it stays above the floor
    const lift = -0.55 * Math.max(0, lean[0] + lean[1]) - 2 * Math.max(0, -y);
    const st = small?.turn || [0, 0, 0];
    p.podSmall = { ...(small || {}), turn: [st[0] + lift, st[1], st[2]] };
    if (spike) p.spike = spike;
    if (head) p.head = head;
    return p;
  };
  const P = blobPoses();
  const FLAT = { s: 0.7, y: 0, lean: [0.12, 0.42], big: { turn: [-0.3, 0, 1.3], bend: [0.25, 0, 0] }, small: { turn: [0, 0.15, 0] }, head: { turn: [0.1, 0, 0] } };
  const flat = (o = {}) => mk({ ...FLAT, ...o });
  const AIR = { s: 0.97, lean: [0.06, 0.06], big: { turn: [0.5, 0, 0.2], bend: [0.35, 0, 0] }, small: { turn: [-0.45, 0.1, 0], bend: [0.3, 0, 0] }, spike: { turn: [0.1, 0, 0] }, head: { turn: [0.05, 0, 0] } };
  const air = (o = {}) => mk({ ...AIR, ...o });
  const poses = {
    ...P,
    // idle
    sag: mk({ s: 0.94, y: -0.025, lean: [0.03, 0.03], big: { bend: [0.06, 0, 0.05] }, small: { bend: [0.05, 0, 0] }, spike: { bend: [0.04, 0, 0] }, head: { turn: [0.05, 0, 0] } }),
    swell: mk({ s: 1.06, y: 0.03, lean: [-0.02, -0.03], big: { bend: [-0.07, 0, -0.04] }, small: { bend: [-0.04, 0, 0] }, spike: { bend: [-0.05, 0, 0] }, head: { turn: [-0.04, 0, 0] } }),
    // walk: an oozing crawl
    walkA: mk({ s: 0.94, y: -0.02, lean: [-0.06, -0.05], small: { turn: [-0.15, -0.15, 0] }, big: { bend: [0.06, 0, 0.03] }, head: { turn: [0.04, 0, 0] } }),
    walkB: mk({ s: 1.05, y: 0.02, lean: [0.12, 0.1], small: { turn: [0.05, 0.3, 0], move: [0, 0, 0.05] }, big: { bend: [-0.08, 0, -0.03] }, spike: { bend: [0.06, 0, 0] }, head: { turn: [-0.05, 0.06, 0] } }),
    walkC: mk({ s: 0.95, y: -0.02, lean: [-0.05, -0.06], small: { turn: [-0.1, -0.1, 0] }, big: { bend: [0.08, 0, 0.06] }, spike: { bend: [-0.04, 0, 0] }, head: { turn: [0.03, -0.04, 0] } }),
    walkD: mk({ s: 1.04, y: 0.02, lean: [0.1, 0.12], small: { turn: [0.08, 0.25, 0], move: [0, 0, 0.04] }, big: { bend: [-0.06, 0, -0.05] }, spike: { bend: [0.04, 0, 0] }, head: { turn: [-0.04, -0.03, 0] } }),
    // crouch: flatten
    crouchStart: mk({ s: 0.88, lean: [0.05, 0.15], small: { turn: [0, 0.1, 0] }, big: { turn: [-0.4, 0, 0.1] }, head: { turn: [0.05, 0, 0] } }),
    crouchDip: mk({ ...FLAT, s: 0.64, y: -0.01, lean: [0.14, 0.48], big: { turn: [-0.3, 0, 1.4], bend: [0.3, 0, 0] }, small: { turn: [0, 0.2, 0] }, head: { turn: [0.14, 0, 0] } }),
    flatten: flat(),
    // jump (in place)
    jumpSquat: mk({ s: 0.78, y: -0.04, lean: [0.15, 0.12], big: { turn: [0.35, 0, 0.1], bend: [0.1, 0, 0] }, small: { turn: [-0.15, 0.1, 0] }, head: { turn: [0.1, 0, 0] } }),
    jumpLaunch: mk({ s: 1.25, y: 0.08, lean: [-0.08, -0.06], big: { turn: [-0.3, 0, 0], bend: [-0.12, 0, 0] }, small: { turn: [-0.35, 0, 0] }, spike: { turn: [-0.1, 0, 0] }, head: { turn: [-0.08, 0, 0] } }),
    jumpRise: mk({ s: 1.15, y: 0.06, lean: [-0.04, -0.04], big: { turn: [-0.15, 0, 0.05], bend: [-0.05, 0, 0] }, small: { turn: [-0.3, 0, 0] }, spike: { turn: [-0.06, 0, 0] } }),
    jumpPeak: air(),
    jumpFall: mk({ s: 1.12, y: 0.04, lean: [-0.05, -0.08], big: { turn: [-0.4, 0, 0.1], bend: [-0.1, 0, 0] }, small: { turn: [-0.3, 0, 0] }, spike: { turn: [-0.15, 0, 0] }, head: { turn: [-0.06, 0, 0] } }),
    jumpFall2: mk({ s: 1.16, y: 0.05, lean: [-0.06, -0.1], big: { turn: [-0.5, 0, 0.12], bend: [-0.14, 0, 0] }, small: { turn: [-0.35, 0, 0] }, spike: { turn: [-0.2, 0, 0] }, head: { turn: [-0.08, 0, 0] } }),
    jumpLand: mk({ s: 0.74, y: -0.03, lean: [0.18, 0.14], big: { turn: [0.4, 0, 0.15], bend: [0.12, 0, 0] }, small: { turn: [-0.35, 0.1, 0] }, head: { turn: [0.1, 0, 0] } }),
    jumpSettle: mk({ s: 0.96, lean: [0.03, 0.02], big: { bend: [0.04, 0, 0] } }),
    // dash: a low stretched lunge
    dashGather: mk({ s: 0.84, y: -0.03, lean: [-0.12, -0.1], big: { turn: [-0.2, 0, 0] }, small: { turn: [-0.15, -0.1, 0] }, head: { turn: [-0.05, 0, 0] } }),
    dashLunge: mk({ s: 0.86, y: -0.02, lean: [0.28, 0.22], big: { turn: [-0.6, 0, 0.1], bend: [-0.15, 0, 0] }, small: { turn: [-0.25, 0.4, 0], move: [0, 0, 0.05] }, spike: { turn: [-0.2, 0, 0] }, head: { turn: [0.12, 0.1, 0] } }),
    dashLunge2: mk({ s: 0.88, y: -0.02, lean: [0.24, 0.2], big: { turn: [-0.7, 0, 0.12], bend: [-0.2, 0, 0] }, small: { turn: [-0.25, 0.35, 0], move: [0, 0, 0.04] }, spike: { turn: [-0.28, 0, 0] }, head: { turn: [0.1, 0.08, 0] } }),
    dashStop: mk({ s: 0.78, y: -0.04, lean: [0.12, 0.2], big: { turn: [0.3, 0, 0.1], bend: [0.1, 0, 0] }, head: { turn: [0.08, 0, 0] } }),
    // block: pull back, the big pseudopod curls across the front
    blockFlinch: mk({ s: 1.05, lean: [-0.12, -0.1], big: { turn: [-0.2, 0, 0] }, head: { turn: [-0.1, 0, 0] } }),
    block: mk({ s: 0.86, y: -0.03, lean: [-0.14, -0.08], big: { turn: [0.8, 0.5, -0.2], bend: [0.35, 0, 0] }, small: { turn: [-0.4, 0.3, 0], bend: [0.2, 0, 0] }, head: { turn: [-0.1, 0, 0] } }),
    // hit: a jiggle recoil
    hitBack: mk({ s: 1.1, y: 0.03, lean: [-0.3, -0.25], big: { turn: [-0.5, 0, 0.25], bend: [-0.2, 0, 0] }, small: { turn: [-0.3, -0.2, 0] }, spike: { turn: [-0.25, 0, 0] }, head: { turn: [-0.25, -0.1, 0] } }),
    hitSquash: mk({ s: 0.84, y: -0.03, lean: [-0.12, -0.06], big: { turn: [0.2, 0, 0.1], bend: [0.2, 0, 0] }, spike: { turn: [0.1, 0, 0] }, head: { turn: [0.1, 0, 0] } }),
    hitJiggle: mk({ s: 1.04, lean: [0.08, 0.06], big: { turn: [-0.1, 0, 0], bend: [-0.1, 0, 0] }, head: { turn: [-0.05, 0, 0] } }),
    hitSettle: mk({ s: 0.98, lean: [-0.02, -0.02] }),
    // victory: a gloating, eye-rolling wobble
    vicLow: mk({ s: 0.94, lean: [0.05, 0], big: { turn: [-0.2, 0, 0.1] }, spike: { turn: [0.2, 0, 0] }, head: { turn: [-0.1, 0, 0] } }),
    vicL: mk({ s: 1.04, y: 0.02, lean: [-0.1, -0.1], cam: [0.12, 0.12], big: { turn: [-0.12, 0, 0.3], bend: [-0.15, 0, 0.1] }, small: { turn: [-0.2, 0.2, 0] }, spike: { turn: [0.3, 0, 0], bend: [-0.15, 0, 0] }, head: { turn: [-0.25, 0.3, 0.1] } }),
    vicMid: mk({ s: 1.1, y: 0.04, lean: [-0.15, -0.12], big: { turn: [-0.25, 0, 0.1], bend: [-0.25, 0, 0] }, spike: { turn: [0.5, 0, 0] }, head: { turn: [-0.3, 0, 0] } }),
    vicR: mk({ s: 0.96, lean: [0, -0.05], cam: [-0.12, -0.12], big: { turn: [0.15, 0, -0.15], bend: [0.1, 0, -0.1] }, small: { turn: [-0.1, -0.2, 0] }, spike: { turn: [0.1, 0, 0], bend: [0.15, 0, 0] }, head: { turn: [-0.2, -0.3, -0.1] } }),

    // 5L: small pseudopod jab
    L0: mk({ s: 0.97, lean: [-0.03, -0.02], small: { turn: [0.1, 0.1, 0.05], move: [0, 0, -0.03] } }),
    L1: mk({ s: 0.94, y: -0.01, lean: [-0.06, -0.04], small: { turn: [0.02, 0.2, 0.1], move: [0, 0, -0.06], bend: [0.15, 0, 0] }, head: { turn: [0.04, 0, 0] } }),
    L2: mk({ s: 0.98, z: 0.06, lean: [0.08, 0.06], small: { turn: [-0.5, 0.65, 0], move: [0.12, 0.06, 0.28], bend: [-0.15, 0, 0] }, head: { turn: [0.1, 0.2, 0] } }),
    L3: mk({ s: 0.97, z: 0.05, lean: [0.06, 0.05], small: { turn: [-0.45, 0.6, 0], move: [0.1, 0.05, 0.22], bend: [-0.1, 0, 0] }, head: { turn: [0.08, 0.15, 0] } }),
    L4: mk({ s: 0.98, z: 0.02, lean: [0.02, 0.02], small: { turn: [-0.1, 0.25, 0], move: [0.03, 0.02, 0.06] } }),
    // 5M: big pseudopod rears, then hooks down and forward
    M0: mk({ s: 1, lean: [-0.03, -0.03], big: { turn: [-0.2, 0, 0.05], bend: [-0.1, 0, 0] } }),
    M1: mk({ s: 1.05, y: 0.02, lean: [-0.08, -0.08], big: { turn: [-0.55, 0, 0.1], bend: [-0.25, 0, 0] }, head: { turn: [-0.05, 0, 0] } }),
    M2: mk({ s: 1.08, y: 0.03, lean: [-0.1, -0.1], big: { turn: [-0.7, 0, 0.12], bend: [-0.3, 0, 0] }, head: { turn: [-0.06, 0, 0] } }),
    M3: mk({ s: 0.95, z: 0.12, lean: [0.12, 0.1], big: { turn: [1.25, 0, -0.7], bend: [[0.05, 0, 0], [-0.15, 0, 0], [-0.25, 0, 0]], move: [0.04, 0, 0.08] }, head: { turn: [0.08, 0.15, 0] } }),
    M4: mk({ s: 0.96, z: 0.11, lean: [0.1, 0.09], big: { turn: [1.2, 0, -0.67], bend: [[0.05, 0, 0], [-0.1, 0, 0], [-0.15, 0, 0]], move: [0.04, 0, 0.07] }, head: { turn: [0.07, 0.12, 0] } }),
    M5: mk({ s: 0.97, z: 0.05, lean: [0.04, 0.03], big: { turn: [0.6, 0, -0.3], bend: [0.05, 0, 0] } }),
    M6: mk({ s: 0.99, z: 0.01, big: { turn: [0.1, 0, -0.05] } }),
    // 5H: the whole mass rears up and back, then slams forward and down
    H0: mk({ s: 1.04, lean: [-0.06, -0.05], big: { turn: [-0.15, 0, 0.05] } }),
    H1: mk({ s: 1.14, y: 0.03, z: -0.05, lean: [-0.22, -0.18], big: { turn: [-0.45, 0, 0.2] }, small: { turn: [-0.2, 0, 0] }, spike: { turn: [-0.15, 0, 0] }, head: { turn: [-0.15, 0, 0] } }),
    H2: mk({ s: 1.18, y: 0.04, z: -0.06, lean: [-0.28, -0.22], big: { turn: [-0.55, 0, 0.25] }, small: { turn: [-0.25, 0, 0] }, spike: { turn: [-0.2, 0, 0] }, head: { turn: [-0.2, 0, 0] } }),
    H3: mk({ s: 1.06, y: 0.02, z: 0.04, lean: [0.06, 0.14], big: { turn: [0.2, 0, -0.1] }, small: { turn: [-0.4, 0.2, 0] }, spike: { turn: [-0.15, 0, 0] }, head: { turn: [-0.05, 0.1, 0] } }),
    H4: mk({ s: 0.72, y: 0, z: 0.25, lean: [0.12, 0.75], big: { turn: [0.45, 0, -0.5], bend: [0.15, 0, 0] }, small: { turn: [-0.45, 0.5, 0.15], move: [0.04, 0.05, 0.06] }, spike: { turn: [-0.15, 0, 0] }, head: { turn: [-0.15, 0.2, 0] } }),
    H5: mk({ s: 0.76, y: 0, z: 0.23, lean: [0.1, 0.68], big: { turn: [0.42, 0, -0.45], bend: [0.12, 0, 0] }, small: { turn: [-0.4, 0.45, 0.12], move: [0.04, 0.04, 0.05] }, spike: { turn: [-0.12, 0, 0] }, head: { turn: [-0.12, 0.18, 0] } }),
    H6: mk({ s: 1.05, z: 0.12, lean: [0.05, 0.1], big: { turn: [0.3, 0, -0.2] }, small: { turn: [-0.3, 0.2, 0] }, head: { turn: [-0.05, 0.05, 0] } }),
    H7: mk({ s: 0.95, z: 0.05, lean: [0.03, 0.02], big: { turn: [0.1, 0, -0.05] } }),
    H8: mk({ s: 1, z: 0.01 }),
    // 5E: the eye-spike whips up over the top and stabs forward and down
    E0: mk({ s: 0.98, lean: [-0.03, -0.02], spike: { turn: [0.3, -0.1, 0], bend: [-0.1, 0, 0] } }),
    E1: mk({ s: 0.95, lean: [-0.08, -0.06], spike: { turn: [0.9, -0.2, 0], bend: [-0.2, 0, 0] }, big: { turn: [-0.2, 0, 0.2] } }),
    E2: mk({ s: 0.94, lean: [-0.12, -0.1], spike: { turn: [1.4, -0.3, 0], bend: [-0.2, 0, 0] }, big: { turn: [-0.3, 0, 0.25] } }),
    E3: mk({ s: 1.06, y: 0.02, lean: [-0.18, -0.15], spike: { turn: [1.6, -0.35, 0], bend: [-0.35, 0, 0] }, big: { turn: [-0.35, 0, 0.3] }, head: { turn: [-0.08, 0, 0] } }),
    E4: mk({ s: 1.1, y: 0.03, lean: [-0.2, -0.18], spike: { turn: [1.65, -0.4, 0], bend: [-0.4, 0, 0] }, big: { turn: [-0.4, 0, 0.32] }, head: { turn: [-0.1, 0, 0] } }),
    E5: mk({ s: 0.94, z: 0.12, lean: [0.18, 0.14], spike: { turn: [2.95, -0.6, 0], bend: [0.05, 0, 0], move: [0.03, 0, 0.06] }, big: { turn: [-0.2, 0, 0.35] }, head: { turn: [0.08, 0.1, 0] } }),
    E6: mk({ s: 0.95, z: 0.11, lean: [0.16, 0.12], spike: { turn: [2.9, -0.6, 0], bend: [0.08, 0, 0], move: [0.03, 0, 0.05] }, big: { turn: [-0.2, 0, 0.33] }, head: { turn: [0.07, 0.08, 0] } }),
    E7: mk({ s: 0.98, z: 0.07, lean: [0.08, 0.06], spike: { turn: [2.2, -0.4, 0], bend: [0.05, 0, 0] }, big: { turn: [-0.1, 0, 0.2] } }),
    E8: mk({ s: 1.02, z: 0.03, lean: [0.02, 0.02], spike: { turn: [1.0, -0.2, 0] }, big: { turn: [-0.05, 0, 0.1] } }),
    E9: mk({ s: 0.99, spike: { turn: [0.25, 0, 0] } }),
    // 2L: low jab from the flatten
    CL0: flat({ small: { turn: [0.05, 0.1, 0.05], move: [0, 0, -0.04] } }),
    CL1: flat({ small: { turn: [0.1, 0.1, 0.1], move: [0, 0, -0.06], bend: [0.15, 0, 0] } }),
    CL2: flat({ z: 0.08, lean: [0.16, 0.44], small: { turn: [-0.2, 0.65, 0], move: [0.14, 0.03, 0.38], bend: [-0.12, 0, 0] }, head: { turn: [0.14, 0.15, 0] } }),
    CL3: flat({ z: 0.06, small: { turn: [-0.15, 0.6, 0], move: [0.11, 0.03, 0.3], bend: [-0.08, 0, 0] } }),
    CL4: flat({ z: 0.02, small: { turn: [0, 0.3, 0], move: [0.03, 0, 0.06] } }),
    // 2H: low sweep with the big pseudopod
    CH0: flat({ big: { turn: [-0.5, 0, 1.0], bend: [0.1, 0, 0] } }),
    CH1: flat({ s: 0.72, lean: [0.06, 0.3], big: { turn: [-0.6, 0, 0.5], bend: [-0.1, 0, 0] } }),
    CH2: flat({ s: 0.74, lean: [0.04, 0.26], big: { turn: [-0.75, 0, 0.6], bend: [-0.2, 0, 0] } }),
    CH3: flat({ z: 0.04, big: { turn: [0.5, 0, -0.3], bend: [0, 0, 0] } }),
    CH4: flat({ z: 0.1, lean: [0.16, 0.44], big: { turn: [1.0, 0, -0.75], bend: [[0.1, 0, 0], [-0.1, 0, 0], [-0.35, 0, 0]], move: [0.06, -0.1, 0.2] }, head: { turn: [0.14, 0.15, 0] } }),
    CH5: flat({ z: 0.1, lean: [0.16, 0.44], big: { turn: [1.12, 0.3, -0.9], bend: [[0.1, 0, 0], [-0.1, 0, 0], [-0.3, 0, 0]], move: [0.06, -0.1, 0.2] }, head: { turn: [0.14, 0.2, 0] } }),
    CH6: flat({ z: 0.06, big: { turn: [0.6, 0, -0.4], move: [0.03, -0.05, 0.1] } }),
    CH7: flat({ z: 0.02, big: { turn: [-0.1, 0, 1.0], bend: [0.15, 0, 0] } }),
    // jL: small pseudopod jab down and forward in the air
    AL1: air({ small: { turn: [-0.7, 0, 0.1], move: [0, 0, -0.05], bend: [0.3, 0, 0] } }),
    AL2: air({ lean: [0.12, 0.1], small: { turn: [0.45, 0.6, 0], move: [0.1, 0, 0.22], bend: [-0.15, 0, 0] }, head: { turn: [0.12, 0.1, 0] } }),
    AL3: air({ lean: [0.1, 0.08], small: { turn: [0.4, 0.55, 0], move: [0.08, 0, 0.18], bend: [-0.1, 0, 0] } }),
    // jH: the mass flops down and forward in the air
    AH1: air({ s: 1.15, y: 0.04, lean: [-0.25, -0.2], big: { turn: [-0.5, 0, 0.2] } }),
    AH2: air({ s: 1.18, y: 0.05, lean: [-0.3, -0.25], big: { turn: [-0.6, 0, 0.25] }, head: { turn: [-0.15, 0, 0] } }),
    AH3: air({ s: 0.8, z: 0.15, lean: [0.3, 0.6], big: { turn: [1.3, 0, -0.6], bend: [0.15, 0, 0] }, small: { turn: [0.6, 0.5, 0] }, head: { turn: [-0.1, 0.2, 0] } }),
    AH4: air({ s: 0.84, z: 0.14, lean: [0.28, 0.55], big: { turn: [1.25, 0, -0.55], bend: [0.12, 0, 0] }, small: { turn: [0.55, 0.45, 0] }, head: { turn: [-0.08, 0.18, 0] } }),
    AH5: air({ s: 1.02, z: 0.06, lean: [0.12, 0.15] }),
    // throw: grab, pull in, engulf, spit out
    T0: mk({ s: 1.02, lean: [0.05, 0.04], big: { turn: [0.4, 0, -0.2], bend: [-0.1, 0, 0] }, small: { turn: [-0.2, 0.3, 0], move: [0.03, 0, 0.06] } }),
    T1: mk({ s: 0.96, z: 0.08, lean: [0.14, 0.1], big: { turn: [1.0, 0, -0.6], bend: [[0, 0, 0], [0.2, 0, 0], [0.4, 0, 0]], move: [0.04, 0, 0.06] }, small: { turn: [-0.45, 0.6, 0], move: [0.1, 0.06, 0.24], bend: [0.2, 0, 0] }, head: { turn: [0.1, 0.2, 0] } }),
    T2: mk({ s: 1, z: 0.04, lean: [-0.05, -0.05], big: { turn: [0.6, 0, -0.3], bend: [0.5, 0, 0] }, small: { turn: [-0.3, 0.4, 0], move: [0.04, 0.03, 0.1], bend: [0.3, 0, 0] } }),
    T3: mk({ s: 1.06, y: 0.02, lean: [-0.12, -0.1], big: { turn: [0.3, 0, -0.1], bend: [0.5, 0, 0] }, small: { turn: [-0.2, 0.2, 0], bend: [0.3, 0, 0] } }),
    T4: mk({ s: 1.16, y: 0.03, lean: [-0.25, -0.2], big: { turn: [-0.4, 0, 0.2] }, head: { turn: [-0.2, 0, 0] } }),
    T5: mk({ s: 0.82, z: 0.12, lean: [0.12, 0.62], big: { turn: [0.5, 0, -0.45], bend: [0.4, 0, 0] }, small: { turn: [-0.05, 0.4, 0] }, head: { turn: [0.2, 0.1, 0] } }),
    T6: mk({ s: 0.78, z: 0.12, lean: [0.12, 0.66], big: { turn: [0.52, 0, -0.45], bend: [0.45, 0, 0] }, small: { turn: [-0.05, 0.4, 0] }, head: { turn: [0.22, 0.1, 0] } }),
    T7: mk({ s: 0.86, z: 0.1, lean: [0.2, 0.35], cam: [0.08, 0.1], big: { turn: [0.45, 0, -0.35], bend: [0.4, 0, 0] }, small: { turn: [-0.3, 0.3, 0] }, head: { turn: [0.15, 0, 0] } }),
    T8: mk({ s: 1.12, y: 0.03, z: 0.08, lean: [0.1, 0.2], big: { turn: [-0.3, 0, 0.2] }, head: { turn: [-0.3, 0.2, 0] } }),
    T9: mk({ s: 0.98, z: 0.02, lean: [0.02, 0.02] }),
    // special1 Tekeli-li Rush: gather, then a low rolling slide (R3..R8 below)
    R0: mk({ s: 0.86, y: -0.02, z: -0.04, lean: [-0.15, -0.12], big: { turn: [-0.3, 0, 0.1] }, small: { turn: [-0.2, -0.1, 0] }, head: { turn: [-0.1, 0, 0] } }),
    R1: mk({ s: 0.74, y: -0.04, z: -0.06, lean: [-0.08, -0.05], big: { turn: [0.4, 0, 0.2], bend: [0.3, 0, 0] }, small: { turn: [-0.3, 0, 0] }, head: { turn: [0.05, 0, 0] } }),
    R2: mk({ s: 0.7, y: -0.02, z: 0.04, lean: [0.08, 0.45], big: { turn: [-0.3, 0, 1.2], bend: [0.3, 0, 0] }, small: { turn: [0, 0.2, 0], bend: [0.3, 0, 0] }, spike: { turn: [-0.1, 0, 0] }, head: { turn: [0.3, 0.1, 0] } }),
    R9: mk({ s: 0.78, y: -0.03, z: 0.04, lean: [0.12, 0.25], big: { turn: [0.3, 0, 0.1], bend: [0.15, 0, 0] }, head: { turn: [0.1, 0, 0] } }),
    // special2 Eye Bloom: shrink, then puff up big, pseudopods spread (code adds the clay eyes from frame 3)
    B0: mk({ s: 0.86, y: -0.04, lean: [0.06, 0.06], big: { turn: [0.5, 0, 0.3], bend: [0.3, 0, 0] }, small: { turn: [-0.2, -0.2, 0], bend: [0.3, 0, 0] }, spike: { bend: [0.2, 0, 0] }, head: { turn: [0.15, 0, 0] } }),
    B1: mk({ s: 1.18, y: 0.08, lean: [-0.1, -0.12], big: { turn: [-0.3, 0, 0.4], bend: [-0.2, 0, 0] }, small: { turn: [-0.4, -0.3, 0.3] }, spike: { turn: [0.6, 0, 0], bend: [-0.2, 0, 0] }, head: { turn: [-0.25, 0, 0] } }),
    B2: mk({ s: 1.24, y: 0.1, lean: [-0.12, -0.15], big: { turn: [-0.35, 0, 0.45], bend: [-0.25, 0, 0] }, small: { turn: [-0.45, -0.35, 0.35] }, spike: { turn: [0.7, 0, 0], bend: [-0.25, 0, 0] }, head: { turn: [-0.3, 0, 0] } }),
    B3: mk({ s: 1.14, y: 0.07, lean: [-0.08, -0.1], big: { turn: [-0.28, 0, 0.38], bend: [-0.18, 0, 0] }, small: { turn: [-0.4, -0.3, 0.3] }, spike: { turn: [0.55, 0, 0], bend: [-0.18, 0, 0] }, head: { turn: [-0.22, 0.05, 0] } }),
    B4: mk({ s: 1.18, y: 0.08, lean: [-0.1, -0.11], big: { turn: [-0.32, 0, 0.42], bend: [-0.22, 0, 0] }, small: { turn: [-0.42, -0.32, 0.32] }, spike: { turn: [0.6, 0, 0], bend: [-0.22, 0, 0] }, head: { turn: [-0.25, -0.05, 0] } }),
    B7: mk({ s: 0.92, y: -0.02, lean: [0.04, 0.04], big: { turn: [0.1, 0, 0.1] }, head: { turn: [0.05, 0, 0] } }),
    B8: mk({ s: 1.04, y: 0.01, lean: [-0.02, -0.02] }),
    // special3 Protoplasm Spike: the big pseudopod stabs straight up
    S0: mk({ s: 0.84, y: -0.04, lean: [0.06, 0.05], big: { turn: [0.5, 0, 0.2], bend: [0.35, 0, 0] }, head: { turn: [0.1, 0, 0] } }),
    S1: mk({ s: 0.76, y: -0.06, lean: [0.08, 0.06], big: { turn: [0.8, 0, 0.2], bend: [0.45, 0, 0] }, head: { turn: [0.12, 0, 0] } }),
    S2: mk({ s: 1.12, y: 0.06, lean: [-0.04, -0.06], big: { turn: [0.1, 0, -0.2], bend: [-0.2, 0, 0], move: [0, 0.08, 0.03] }, head: { turn: [-0.1, 0, 0] } }),
    S3: mk({ s: 1.26, y: 0.12, lean: [-0.05, -0.1], big: { turn: [0.3, 0.3, -0.35], bend: [[-0.1, 0, 0], [-0.15, 0, 0], [-0.15, 0, 0]], move: [0, 0.18, 0.06] }, head: { turn: [-0.2, 0, 0] } }),
    S4: mk({ s: 1.3, y: 0.14, lean: [-0.06, -0.12], big: { turn: [0.34, 0.3, -0.37], bend: [[-0.1, 0, 0], [-0.18, 0, 0], [-0.18, 0, 0]], move: [0, 0.22, 0.07] }, head: { turn: [-0.22, 0, 0] } }),
    S5: mk({ s: 1, y: 0.03, big: { turn: [0.1, 0, 0.05], move: [0, 0.08, 0] } }),
    S6: mk({ s: 0.86, y: -0.03, lean: [0.06, 0.05], big: { turn: [0.4, 0, 0.1], bend: [0.2, 0, 0] } }),
    S7: mk({ s: 1.04, y: 0.01, big: { turn: [0.05, 0, 0] } }),
    S8: mk({ s: 0.97 }),
    // madness "Tekeli-li!": rears up shrieking, then the face lobe surges forward, mouths gaping
    Z0: mk({ s: 1.04, lean: [-0.06, -0.06], head: { turn: [-0.1, 0, 0] } }),
    Z1: mk({ s: 1.12, y: 0.04, lean: [-0.15, -0.15], head: { turn: [-0.3, 0, 0] }, big: { turn: [-0.4, 0, 0.3] }, spike: { turn: [0.5, 0, 0] } }),
    Z2: mk({ s: 1.2, y: 0.07, lean: [-0.2, -0.22], head: { turn: [-0.45, 0.1, 0] }, big: { turn: [-0.6, 0, 0.45] }, spike: { turn: [0.8, 0, 0] } }),
    Z3: mk({ s: 1.24, y: 0.08, lean: [-0.22, -0.25], head: { turn: [-0.5, -0.05, 0] }, big: { turn: [-0.65, 0, 0.5] }, spike: { turn: [0.85, 0, 0] } }),
    Z4: mk({ s: 1.22, y: 0.08, lean: [-0.24, -0.26], head: { turn: [-0.5, 0.08, 0] }, big: { turn: [-0.68, 0, 0.52] }, spike: { turn: [0.9, 0, 0] } }),
    Z5: mk({ s: 0.82, z: 0.2, lean: [0.08, 0.55], head: { turn: [-0.5, 0.3, 0], move: [0.06, 0, 0.08] }, big: { turn: [0.6, 0, -0.4] }, small: { turn: [-0.35, 0.5, 0.1], move: [0.04, 0.05, 0.06] }, spike: { turn: [0.9, -0.3, 0] } }),
    Z6: mk({ s: 0.86, z: 0.19, lean: [0.08, 0.52], cam: [0.06, 0.06], head: { turn: [-0.5, 0.15, 0.1], move: [0.06, 0, 0.08] }, big: { turn: [0.55, 0, -0.35] }, small: { turn: [-0.3, 0.45, 0.1], move: [0.04, 0.05, 0.06] }, spike: { turn: [1.0, -0.3, 0] } }),
    Z7: mk({ s: 1, z: 0.12, lean: [0.12, 0.15], head: { turn: [-0.1, 0.1, 0] }, big: { turn: [0.2, 0, -0.1] }, spike: { turn: [0.5, 0, 0] } }),
    Z8: mk({ s: 0.92, z: 0.06, lean: [0.05, 0.05], spike: { turn: [0.2, 0, 0] } }),
    Z9: mk({ s: 1.03, z: 0.03 }),
    Z10: mk({ s: 0.98, z: 0.01 }),
    // horror "At the Mountains of Madness": rears up huge, then lunges over the victim (engulf)
    X0: mk({ s: 1.06, lean: [-0.08, -0.08], head: { turn: [-0.1, 0, 0] } }),
    X1: mk({ s: 1.18, y: 0.05, lean: [-0.18, -0.2], big: { turn: [-0.6, 0, 0.6], bend: [-0.3, 0, 0] }, small: { turn: [-0.5, -0.2, 0.3] }, head: { turn: [-0.3, 0, 0] }, spike: { turn: [0.7, 0, 0] } }),
    X2: mk({ s: 1.26, y: 0.1, lean: [-0.24, -0.28], big: { turn: [-0.8, 0, 0.8], bend: [-0.35, 0, 0] }, small: { turn: [-0.6, -0.25, 0.35] }, head: { turn: [-0.4, 0, 0] }, spike: { turn: [1.0, 0, 0] } }),
    X3: mk({ s: 1.3, y: 0.12, lean: [-0.26, -0.3], big: { turn: [-0.85, 0, 0.85], bend: [-0.38, 0, 0] }, small: { turn: [-0.62, -0.25, 0.38] }, head: { turn: [-0.45, 0.05, 0] }, spike: { turn: [1.05, 0, 0] } }),
    X4: mk({ s: 1.28, y: 0.12, lean: [-0.22, -0.24], big: { turn: [-0.8, 0, 0.82], bend: [-0.35, 0, 0] }, small: { turn: [-0.6, -0.22, 0.35] }, head: { turn: [-0.45, -0.05, 0] }, spike: { turn: [1.0, 0, 0] } }),
    X5: mk({ s: 0.78, z: 0.28, lean: [0.1, 0.72], big: { turn: [0.8, 0, -0.7], bend: [[0.05, 0, 0], [-0.1, 0, 0], [-0.2, 0, 0]], move: [0.04, 0, 0.08] }, small: { turn: [-0.6, 0.6, 0.15], move: [0.12, 0.08, 0.3] }, head: { turn: [-0.6, 0.25, 0] }, spike: { turn: [2.6, -0.5, 0] } }),
    X6: mk({ s: 0.74, z: 0.3, lean: [0.12, 0.74], big: { turn: [0.82, 0, -0.72], bend: [[0.05, 0, 0], [-0.08, 0, 0], [-0.18, 0, 0]], move: [0.04, 0, 0.09] }, small: { turn: [-0.58, 0.6, 0.15], move: [0.13, 0.08, 0.32] }, head: { turn: [-0.58, 0.22, 0] }, spike: { turn: [2.65, -0.5, 0] } }),
    X7: mk({ s: 0.76, z: 0.29, lean: [0.1, 0.72], cam: [0.05, 0.05], big: { turn: [0.78, 0, -0.7], bend: [[0.05, 0, 0], [-0.1, 0, 0], [-0.2, 0, 0]], move: [0.04, 0, 0.08] }, small: { turn: [-0.6, 0.62, 0.15], move: [0.12, 0.08, 0.3] }, head: { turn: [-0.6, 0.28, 0.05] }, spike: { turn: [2.6, -0.45, 0] } }),
    X8: mk({ s: 1, z: 0.18, lean: [0.15, 0.2], big: { turn: [0.6, 0, -0.3] }, small: { turn: [-0.3, 0.3, 0], move: [0.04, 0.02, 0.1] }, spike: { turn: [1.2, -0.2, 0] } }),
    X9: mk({ s: 0.9, z: 0.1, lean: [0.06, 0.06], big: { turn: [0.2, 0, -0.1] }, spike: { turn: [0.4, 0, 0] } }),
    X10: mk({ s: 1.03, z: 0.04 }),
    // knockdown: struck, flung back, splat flat, lie
    K0: mk({ s: 1.14, y: 0.04, lean: [-0.3, -0.3], big: { turn: [-0.6, 0, 0.3], bend: [-0.2, 0, 0] }, small: { turn: [-0.3, -0.2, 0] }, spike: { turn: [-0.25, 0, 0] }, head: { turn: [-0.3, -0.1, 0] } }),
    K1: mk({ s: 1.1, y: 0.03, z: -0.06, lean: [-0.35, -0.35], big: { turn: [-0.8, 0, 0.5], bend: [-0.25, 0, 0] }, small: { turn: [-0.4, -0.3, 0] }, spike: { turn: [-0.3, 0, 0] }, head: { turn: [-0.35, 0, 0] } }),
    K2: mk({ s: 0.8, y: -0.01, z: -0.1, lean: [-0.38, -0.4], big: { turn: [-1, 0, 0.6], bend: [-0.2, 0, 0] }, small: { turn: [-0.3, -0.4, 0] }, spike: { turn: [-0.3, 0, 0] }, head: { turn: [-0.2, 0, 0] } }),
    K3: mk({ s: 0.5, y: -0.03, z: -0.1, lean: [-0.3, -0.35], big: { turn: [-1.2, 0, 0.6], bend: [0.2, 0, 0] }, small: { turn: [-0.2, -0.5, 0] }, spike: { turn: [-0.3, 0, 0], bend: [0.15, 0, 0] }, head: { turn: [0.3, 0, 0] } }),
    K4: mk({ s: 0.62, y: -0.03, z: -0.1, lean: [-0.22, -0.28], big: { turn: [-1.1, 0, 0.55], bend: [0.1, 0, 0] }, small: { turn: [-0.25, -0.45, 0] }, spike: { turn: [-0.25, 0, 0] }, head: { turn: [0.2, 0, 0] } }),
    K5: mk({ s: 0.52, y: -0.03, z: -0.1, lean: [-0.28, -0.34], big: { turn: [-1.2, 0, 0.62], bend: [0.25, 0, 0] }, small: { turn: [-0.2, -0.5, 0] }, spike: { turn: [-0.3, 0, 0], bend: [0.15, 0, 0] }, head: { turn: [0.32, 0, 0] } }),
    K6: mk({ s: 0.5, y: -0.03, z: -0.1, lean: [-0.3, -0.36], big: { turn: [-1.22, 0, 0.62], bend: [0.3, 0, 0] }, small: { turn: [-0.2, -0.52, 0] }, spike: { turn: [-0.32, 0, 0], bend: [0.18, 0, 0] }, head: { turn: [0.38, 0, 0] } }),
    // intro: forms up from a flat dome
    I0: mk({ s: 0.5, y: -0.03, lean: [0.1, 0.45], big: { turn: [-0.3, 0, 1.4], bend: [0.35, 0, 0] }, small: { turn: [-0.2, 0, 0] }, spike: { turn: [-0.15, 0, 0] }, head: { turn: [0.35, 0, 0] } }),
    I1: mk({ s: 0.52, y: -0.03, lean: [0.1, 0.43], big: { turn: [-0.3, 0, 1.35], bend: [0.33, 0, 0] }, small: { turn: [-0.2, 0, 0] }, spike: { turn: [-0.15, 0, 0] }, head: { turn: [0.33, 0.05, 0] } }),
    I2: mk({ s: 0.72, y: -0.02, lean: [0.06, 0.2], big: { turn: [-0.2, 0, 1.0], bend: [0.25, 0, 0] }, small: { turn: [0, 0, 0] }, head: { turn: [0.2, 0, 0] } }),
    I3: mk({ s: 0.64, y: -0.025, lean: [0.08, 0.3], big: { turn: [-0.25, 0, 1.15], bend: [0.3, 0, 0] }, head: { turn: [0.25, 0, 0] } }),
    I4: mk({ s: 0.95, y: -0.01, lean: [-0.04, -0.04], big: { turn: [0.4, 0, 0.2], bend: [0.2, 0, 0] }, head: { turn: [0.05, 0, 0] } }),
    I5: mk({ s: 1.22, y: 0.08, lean: [-0.12, -0.14], big: { turn: [-0.35, 0, 0.05], bend: [-0.2, 0, 0] }, spike: { turn: [0.35, 0, 0] }, head: { turn: [-0.15, 0, 0] } }),
    I6: mk({ s: 0.88, y: -0.02, lean: [0.06, 0.05], big: { turn: [0.15, 0, 0], bend: [0.1, 0, 0] }, spike: { turn: [0.1, 0, 0] }, head: { turn: [0.05, 0, 0] } }),
    I7: mk({ s: 1.05, y: 0.02, lean: [-0.03, -0.03], big: { bend: [-0.05, 0, 0] }, head: { turn: [-0.04, 0.35, 0] } }),
    I8: mk({ s: 1.02, y: 0.01, head: { turn: [-0.04, -0.3, 0] }, big: { bend: [0.04, 0, 0] } }),
  };
  // Tekeli-li Rush roll cycle (special1 frames 3..8): a low squashed mass rippling forward, the face tumbling.
  for (let k = 0; k < 6; k++) {
    const f = (2 * Math.PI * k) / 6, sn = Math.sin, cs = Math.cos;
    poses[`roll${k}`] = mk({
      s: 0.7 + 0.05 * cs(f), y: -0.02 + 0.015 * cs(f), z: 0.04,
      lean: [0.08 + 0.08 * sn(f), 0.45 + 0.25 * sn(f - 1.2)], cam: [0.06 * cs(f), 0.06 * cs(f - 1)],
      big: { turn: [-0.3 + 0.3 * sn(f + 2), 0, 1.2], bend: [0.3, 0, 0] },
      small: { turn: [-0.25 + 0.12 * sn(f + 1), 0.2, 0], bend: [0.3, 0, 0] },
      spike: { turn: [-0.1 + 0.25 * sn(f + 3), 0, 0], bend: [0.1 * sn(f), 0, 0] },
      head: { turn: [-0.1 + 0.4 * sn(f + 0.5), 0.15 * cs(f), 0] },
    });
  }
  const seq = (names, o = {}) => ({ loop: false, ...o, keys: names.map((n, i) => (Array.isArray(n) ? [n[0], n[1], n[2]].filter((x) => x !== undefined) : [i, n])) });
  const clips = {
    // G1 core
    idle: { loop: true, fps: 8, keys: [[0, 'rest'], [5, 'sag'], [10, 'rest'], [15, 'swell'], [20, 'rest']] },
    walk: { loop: true, keys: [[0, 'walkA'], [2, 'walkB'], [4, 'walkC'], [6, 'walkD'], [8, 'walkA']] },
    crouch: { loop: false, keys: [[0, 'crouchStart'], [2, 'crouchDip', 'out'], [3, 'flatten']] },
    jump: seq(['jumpSquat', 'jumpLaunch', 'jumpRise', 'jumpPeak', 'jumpFall', 'jumpFall2', 'jumpLand', 'jumpSettle']),
    dash: { loop: false, keys: [[0, 'dashGather'], [1, 'dashLunge'], [3, 'dashLunge2'], [4, 'dashStop'], [5, 'jumpSettle']] },
    block: seq(['blockFlinch', 'block', 'block']),
    hit: seq(['hitBack', 'hitSquash', 'hitJiggle', 'hitSettle']),
    victory: { loop: true, keys: [[0, 'vicLow'], [5, 'vicL'], [10, 'vicMid'], [15, 'vicR'], [20, 'vicLow']] },
    // G2 normals
    '5L': seq(['L0', 'L1', 'L2', 'L3', 'L4']),
    '5M': seq(['M0', 'M1', 'M2', 'M3', 'M4', 'M5', 'M6']),
    '5H': seq(['H0', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'H7', 'H8']),
    '5E': seq(['E0', 'E1', 'E2', 'E3', 'E4', 'E5', 'E6', 'E7', 'E8', 'E9']),
    '2L': seq(['CL0', 'CL1', 'CL2', 'CL3', 'CL4']),
    '2H': seq(['CH0', 'CH1', 'CH2', 'CH3', 'CH4', 'CH5', 'CH6', 'CH7', 'flatten']),
    jL: seq(['jumpPeak', 'AL1', 'AL2', 'AL3', 'jumpPeak']),
    jH: seq(['jumpPeak', 'AH1', 'AH2', 'AH3', 'AH4', 'AH5', 'jumpPeak']),
    throw: seq(['T0', 'T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9']),
    // G3 specials + madness
    special1: seq(['R0', 'R1', 'R2', 'roll0', 'roll1', 'roll2', 'roll3', 'roll4', 'roll5', 'R9']),
    special2: seq(['B0', 'B1', 'B2', 'B3', 'B4', 'B3', 'B4', 'B7', 'B8', 'sag']),
    special3: seq(['S0', 'S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8', 'rest']),
    madness: seq(['Z0', 'Z1', 'Z2', 'Z3', 'Z4', 'Z5', 'Z6', 'Z7', 'Z8', 'Z9', 'Z10', 'rest']),
    // G4 wide
    knockdown: seq(['K0', 'K1', 'K2', 'K3', 'K4', 'K5', 'K6', 'K6', 'K6', 'K6']),
    horror: seq(['X0', 'X1', 'X2', 'X3', 'X4', 'X5', 'X6', 'X7', 'X8', 'X9', 'X10', 'rest']),
    intro: { loop: false, keys: [[0, 'I0'], [2, 'I1'], [3, 'I0'], [5, 'I2'], [7, 'I3'], [9, 'I4'], [11, 'I5'], [13, 'I6'], [15, 'sag'], [17, 'I7'], [19, 'I8'], [21, 'rest']] },
  };
  return { poses, clips };
}
