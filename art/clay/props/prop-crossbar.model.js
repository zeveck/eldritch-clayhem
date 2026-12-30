// "Nyarlathotep's marionette control (his Horror: strings run from it to the victim): a cross of black lacquered
//  rods with gold end knobs and little gold hook rings under the ends for the strings; floats, turned toward the
//  camera. 200 px on screen." Static. Attach points StringL / StringR / StringHead are the string hooks.
import { GOLDMAT } from './proplib.js';
export const meta = { name: 'prop-crossbar', light: 'studio', backdrop: 0xeedcc0, floats: true };

export function build({ sd, op, piece, root }) {
  const BLACK = 0x2c2629, GOLD = 0xe0b45a;
  const LAQ = { detail: 1.0, prints: 0.5, shine: 0.5, scale: 7, wax: 0.45, tint: 0.5 };
  const body = root.part('body', { turn: [0, -Math.PI / 2 + 0.35, 0] });
  const Y = 0.62;
  const rods = op.union(sd.capsule([-0.74, Y, 0], [0.74, Y, 0], 0.065), sd.capsule([0, 0.24, 0], [0, 0.98, 0], 0.065));
  body.add(piece(rods, BLACK, { seed: 261, lumps: 0.4, dents: 0.6, detail: 32, material: LAQ }));
  const knobs = op.union(sd.sphere(-0.8, Y, 0, 0.09), sd.sphere(0.8, Y, 0, 0.09), sd.sphere(0, 1.02, 0, 0.09), sd.sphere(0, 0.2, 0, 0.09), sd.cylinder(0, Y, 0, 0.1, 0.075, 0.02));
  body.add(piece(knobs, GOLD, { seed: 262, lumps: 0.3, dents: 0.5, detail: 40, material: GOLDMAT }));
  const ring = (x, y) => op.move(op.rotateX(sd.torus(0, 0, 0, 0.05, 0.03), Math.PI / 2), x, y, 0);
  body.add(piece(op.union(ring(-0.62, Y - 0.1), ring(0.62, Y - 0.1), ring(0, 0.09)), GOLD, { seed: 263, lumps: 0.2, dents: 0, detail: 70, material: GOLDMAT }));
  body.attach('StringL', [-0.62, Y - 0.15, 0]);
  body.attach('StringR', [0.62, Y - 0.15, 0]);
  body.attach('StringHead', [0, 0.04, 0]);
  body.attach('Grip', [0, 0.85, 0]);
  return { poses: {}, clips: {} };
}
