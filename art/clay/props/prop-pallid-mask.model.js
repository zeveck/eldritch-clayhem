// "The Pallid Mask of the King in Yellow (Carcosa Horror; set on the victim's Head): a long, smooth, slightly
//  lumpy bone-white oval with a narrow chin, two dark eye slits and nothing else, matching the King's own mask;
//  floats, turned well toward the camera so both slits read. 80 px on screen." Static.
import { MAT } from './proplib.js';
export const meta = { name: 'prop-pallid-mask', light: 'studio', backdrop: 0xeedcc0, floats: true };

export function build({ sd, op, piece, root, onSurface }) {
  const MASK = 0xeee6cf, SLIT = 0x2a2026;
  const SKIN = { detail: 1.2, prints: 0.6, shine: 0.3, scale: 7, wax: 0.6, tint: 0.4 };
  const body = root.part('body', { turn: [0, -1.1, 0] });
  const C = [0, 0.55, -0.05];
  let mask = op.blend(0.08, sd.ellipsoid(0, 0.6, 0, 0.3, 0.38, 0.2), sd.ellipsoid(0, 0.3, 0.02, 0.2, 0.28, 0.15));
  mask = op.carve(0.04, mask, sd.ellipsoid(0, 0.55, -0.24, 0.28, 0.5, 0.2));      // hollow back
  body.add(piece(mask, MASK, { seed: 191, lumps: 0.3, dents: 0.2, detail: 32, material: SKIN }));
  for (const s of [-1, 1]) {
    const pts = [];
    for (let k = 0; k <= 8; k++) pts.push(onSurface(mask, [0, 0.62, -0.02], [s * (0.06 + k * 0.03), 0.06 - k * 0.008, 1], -0.004));
    body.add(piece(sd.coil(pts, 0.026), SLIT, { seed: 192 + s, lumps: 0, dents: 0, detail: 84, material: { ...SKIN, shine: 0.5 } }));
  }
  body.attach('Core', C);
  return { poses: {}, clips: {} };
}
