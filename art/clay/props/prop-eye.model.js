// "A clay eye (Shoggoth's Eye Bloom, Tekeli-li overlay, Dagon's Horror): a glossy pale-green eyeball with a dark
//  pupil, sunk in a lump of black-teal Shoggoth protoplasm, with a heavy upper lid that blinks; faces the camera.
//  50 px on screen." Clip: blink (loop: open, shut, open).
import { MAT, halfX } from './proplib.js';
export const meta = { name: 'prop-eye', light: 'studio', backdrop: 0xeedcc0, floats: true };

export function build({ sd, op, piece, root, onSurface }) {
  const TEAL = 0x2e4449, EYE = 0xc4eaa0, PUPIL = 0x1a1612, LID = 0x36525a;
  const M = { detail: 1.6, prints: 0.8, shine: 0.5, scale: 5, wax: 0.5, tint: 0.8 };
  const GL = { detail: 0.4, prints: 0.1, shine: 0.95, scale: 5, wax: 0.3, tint: 0.2 };
  const body = root.part('body', { turn: [0, -1.25, 0] });
  const E = [0, 0.48, 0.1];
  let lump = op.blend(0.06, sd.ellipsoid(0, 0.42, -0.06, 0.46, 0.42, 0.3), sd.sphere(0.3, 0.2, -0.05, 0.18), sd.sphere(-0.32, 0.6, -0.08, 0.16));
  lump = op.carve(0.03, lump, sd.sphere(...E, 0.31));
  body.add(piece(lump, TEAL, { seed: 131, lumps: 0.9, dents: 1, detail: 20, material: M }));
  const ball = sd.sphere(...E, 0.28);
  body.add(piece(ball, EYE, { seed: 132, lumps: 0.2, dents: 0, detail: 22, material: GL }));
  body.add(piece(op.skin(ball, sd.sphere(E[0], E[1], E[2] + 0.28, 0.13), 0.03), PUPIL, { seed: 133, lumps: 0, dents: 0, detail: 36, material: GL }));
  // the upper lid: a thick shell over the top of the ball (40..140 deg), pivoting on the eye's centre
  const lid = body.part('lid', { at: E });
  let shell = op.carve(0.01, sd.sphere(...E, 0.4), sd.sphere(...E, 0.31));
  const tk = { sd, op };
  shell = op.intersect(shell, halfX(tk, (130 * Math.PI) / 180, E));
  shell = op.intersect(shell, halfX(tk, (50 * Math.PI) / 180, E));
  lid.add(piece(shell, LID, { seed: 134, lumps: 0.6, dents: 0.5, detail: 31, material: M }));
  body.attach('Core', E);
  return {
    poses: { shut: { lid: { turn: [1.25, 0, 0] } }, half: { lid: { turn: [0.6, 0, 0] } } },
    clips: { blink: { loop: true, keys: [[0, 'rest'], [4, 'rest', 'step'], [5, 'half', 'step'], [6, 'shut', 'step'], [7, 'half', 'step'], [8, 'rest', 'step']] } },
  };
}
