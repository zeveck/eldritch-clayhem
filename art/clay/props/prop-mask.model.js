// "One of Nyarlathotep's Thousand Masks in clay: a Black Pharaoh mask - a smooth black face with three red bead
//  eyes, under a gold-and-black striped nemes with lappets to the shoulders, a gold brow band and a striped false
//  beard; floats, turned toward the camera and the right. 120 px on screen (Thousand Masks, his intro)."
//  Clip: pop (pops up: squashed -> stretched -> settles).
import { GOLDMAT, MAT, popClip } from './proplib.js';
export const meta = { name: 'prop-mask', light: 'studio', backdrop: 0xeedcc0, floats: true };

export function build({ sd, op, piece, bead, root, onSurface }) {
  const BLACK = 0x25232e, GOLD = 0xe0b45a, GOLD_D = 0xc1913e, EYE = 0xe8352c;
  const SKINMAT = { detail: 1.2, prints: 0.6, shine: 0.38, scale: 8, wax: 0.45, tint: 0.5 };
  const body = root.part('body', { turn: [0, -0.95, 0] });
  // nemes: a hood shell behind the face, with lappets down each side; black stripes carved into its front
  let nemes = op.blend(0.05,
    sd.ellipsoid(0, 0.66, -0.06, 0.36, 0.34, 0.2),
    sd.box(-0.27, 0.32, -0.02, 0.09, 0.26, 0.07, 0.05), sd.box(0.27, 0.32, -0.02, 0.09, 0.26, 0.07, 0.05));
  nemes = op.intersect(nemes, sd.box(0, 0.6, 0, 1, 0.6, 1, 0.001));
  const stripes = [];
  for (let i = 0; i < 6; i++) { const y = 0.12 + i * 0.13; stripes.push(sd.capsule([-0.5, y, 0.12], [0.5, y + 0.04, 0.12], 0.028)); }
  body.add(piece(nemes, GOLD, { seed: 121, lumps: 0.4, dents: 0.8, detail: 18, material: GOLDMAT }));
  const bands = [];
  for (let i = 0; i < 5; i++) bands.push(sd.box(0, 0.18 + i * 0.15, 0.3, 1, 0.075, 0.32, 0.01));
  body.add(piece(op.skin(nemes, op.union(...bands), 0.02), BLACK, { seed: 122, lumps: 0.2, dents: 0, detail: 28, material: SKINMAT }));
  // the face, brow band and beard
  const FC = [0, 0.5, 0.06];
  const face = op.blend(0.04, sd.ellipsoid(0, 0.52, 0.09, 0.24, 0.3, 0.15), sd.ellipsoid(0, 0.34, 0.11, 0.15, 0.13, 0.11));
  body.add(piece(face, BLACK, { seed: 123, lumps: 0.3, dents: 0, detail: 23, material: SKINMAT }));
  body.add(piece(sd.coil([-0.22, 0.04, 0.22].map((x, i) => onSurface(face, FC, [x * 4, 1.1 - Math.abs(x) * 0.8, 1], 0.0)), 0.045), GOLD, { seed: 124, lumps: 0.3, dents: 0, detail: 46, material: GOLDMAT }));
  let beard = sd.capsule([0, 0.25, 0.12], [0, 0.04, 0.14], 0.055, 0.045);
  body.add(piece(beard, GOLD_D, { seed: 125, lumps: 0.3, dents: 0.3, detail: 40, material: GOLDMAT }));
  for (const [x, y] of [[-0.08, 0.53], [0.08, 0.53], [0, 0.66]]) body.add(bead(onSurface(face, FC, [x * 5, (y - 0.5) * 4, 1], 0.01), 0.032, EYE, { eye: true }));
  body.attach('Core', [0, 0.5, 0]);
  const pop = popClip('body', { frames: 8 });
  return { poses: pop.poses, clips: { pop: pop.clip } };
}
