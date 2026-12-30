// "A Deep One's head popping up out of a puddle (Esoteric Order, Dagon's Horror): Dagon's slate-blue frog-fish
//  head with a pale cream throat, a wide gaping mouth, bulging yellow eyes and a coral-pink fin crest; facing
//  right, staged three-quarter. 100 px on screen." Clip: pop (flat -> up -> settle).
import { MAT, above, popClip } from './proplib.js';
export const meta = { name: 'prop-deep-one-head', light: 'studio', backdrop: 0xeedcc0 };

export function build({ sd, op, piece, bead, root, onSurface }) {
  const SLATE = 0x6a8496, SLATE_D = 0x536d7e, BELLY = 0xe6d8aa, CORAL = 0xea8a88, EYE = 0xf2d24a, MOUTH = 0x8e3a4c;
  const body = root.part('body', { turn: [0, -0.6, 0] });
  const C = [0, 0.48, 0.02];
  let head = op.blend(0.1,
    sd.ellipsoid(0, 0.52, 0, 0.36, 0.3, 0.38),
    sd.ellipsoid(0, 0.3, 0.06, 0.34, 0.26, 0.36),
    sd.cylinder(0, 0.12, -0.02, 0.3, 0.14, 0.08),
    sd.sphere(-0.2, 0.74, 0.14, 0.12), sd.sphere(0.2, 0.74, 0.14, 0.12));
  head = op.carve(0.03, head, sd.ellipsoid(0, 0.4, 0.4, 0.28, 0.1, 0.2));      // the wide frog mouth
  head = above({ sd, op }, head, 0);
  body.add(piece(head, SLATE, { seed: 11, lumps: 0.6, dents: 0.8, detail: 17, floor: 0, material: MAT }));
  body.add(piece(op.skin(head, sd.ellipsoid(0, 0.22, 0.3, 0.32, 0.2, 0.2), 0.035), BELLY, { seed: 12, lumps: 0.4, dents: 0, detail: 22, material: MAT }));
  body.add(piece(sd.ellipsoid(0, 0.4, 0.27, 0.24, 0.07, 0.12), MOUTH, { seed: 13, lumps: 0.2, dents: 0, detail: 36, material: MAT }));
  // coral crest: a scalloped fin from the brow over the top and down the back
  const spikes = [];
  for (let i = 0; i < 7; i++) {
    const a = -0.2 + i * 0.36, base = onSurface(head, C, [0, Math.cos(a), Math.sin(-a) + 0.3], 0.05);
    const tip = [0, base[1] + 0.16 * Math.cos(a) + 0.02, base[2] - 0.14 * Math.sin(a) - 0.04];
    spikes.push(sd.capsule(base, tip, 0.055, 0.03));
  }
  body.add(piece(op.union(...spikes), CORAL, { seed: 14, lumps: 0.5, dents: 0, detail: 40, material: MAT }));
  for (const s of [-1, 1]) {
    body.add(bead(onSurface(head, [s * 0.2, 0.72, 0.1], [s * 0.45, 0.25, 1], 0.03), 0.085, EYE, { eye: true }));
    body.add(piece(sd.ellipsoid(s * 0.15, 0.48, 0.36, 0.04, 0.03, 0.03), SLATE_D, { seed: 15, lumps: 0, dents: 0, detail: 70, material: MAT }));
  }
  body.attach('Head', [0, 0.95, 0]);
  body.attach('Core', C);
  const pop = popClip('body');
  return { poses: pop.poses, clips: { pop: pop.clip } };
}
