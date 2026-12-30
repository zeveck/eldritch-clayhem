// "The Shining Trapezohedron in clay: a black, many-faceted, twisted double-pointed stone with glowing red
//  striations, belted round its middle by a band of Nyarlathotep's gold; floats. 80 px on screen (Nyarlathotep's
//  projectile and Horror)." Static.
import { GOLDMAT } from './proplib.js';
export const meta = { name: 'prop-trapezohedron', light: 'studio', backdrop: 0xeedcc0, floats: true };

export function build({ sd, op, piece, root, onSurface }) {
  const BLACK = 0x26222c, RED = 0xe8352c, GOLD = 0xe0b45a;
  const body = root.part('body', { turn: [0, -0.6, 0] });
  const B = 3, Y = 0.5;
  // facets: half-spaces round the top and bottom, the bottom set twisted half a step (a trapezohedron)
  const cut = (yaw, tilt, h, up) => op.rotateY(op.rotateX(sd.box(0, h - B, 0, B, B, B, 0.01), up ? tilt : Math.PI - tilt), yaw);
  let gem = sd.ellipsoid(0, 0, 0, 0.34, 0.5, 0.34);
  const n = 6;
  for (let i = 0; i < n; i++) {
    gem = op.intersect(gem, cut(i * 2 * Math.PI / n, 0.62, 0.22, true));
    gem = op.intersect(gem, cut((i + 0.5) * 2 * Math.PI / n, 0.62, 0.22, false));
  }
  gem = op.move(gem, 0, Y, 0);
  body.add(piece(gem, BLACK, { seed: 111, lumps: 0.3, dents: 0.6, detail: 29, material: { detail: 0.8, prints: 0.4, shine: 0.7, scale: 6, wax: 0.3, tint: 0.4 } }));
  const C = [0, Y, 0];
  const veins = [[[-0.9, 0.9, 0.2], [-0.8, 0.3, 0.6], [-0.7, -0.2, 0.5]], [[-0.4, 0.8, 0.8], [-0.1, 0.2, 1], [-0.5, -0.6, 0.8]], [[-1, -0.3, -0.3], [-0.8, -0.8, 0.1]]]
    .map((pts) => sd.coil(pts.map((d) => onSurface(gem, C, d, 0.006)), 0.022, 0.016));
  body.add(piece(op.union(...veins), RED, { seed: 112, lumps: 0, dents: 0, detail: 80, material: { detail: 0.3, prints: 0, shine: 0.5, scale: 6, wax: 0.3, tint: 0.2, glow: RED, glowStrength: 0.9 } }));
  body.add(piece(sd.torus(0, Y, 0, 0.3, 0.05), GOLD, { seed: 113, lumps: 0.3, dents: 0.5, detail: 42, material: GOLDMAT }));
  body.attach('Core', C);
  return { poses: {}, clips: {} };
}
