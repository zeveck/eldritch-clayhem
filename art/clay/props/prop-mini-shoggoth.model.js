// "A mini shoggoth (Elder Thing's Shoggoth Whistle): a small, wide dome of glossy black-teal protoplasm on a
//  purple-black puddle skirt, studded with pale-green bead eyes, one small toothed mouth and a short raised
//  pseudopod; facing right, staged three-quarter. 130 px on screen." Clip: slide (loop, sliding in).
import { blob } from '../lib/blob.js';
import { above } from './proplib.js';
export const meta = { name: 'prop-mini-shoggoth', light: 'studio', backdrop: 0xeedcc0 };

export function build({ sd, op, piece, bead, root, onSurface }) {
  const B = blob({ sd, op, piece, bead, onSurface });
  const TEAL = 0x2e4449, SKIRT = 0x2b2d40, PURPLE = 0x48386a, EYE = 0xc4eaa0, TOOTH = 0xeadcb0, MAW = 0x3e1a32;
  const MAT = { detail: 1.6, prints: 0.8, shine: 0.5, scale: 5, wax: 0.5, tint: 0.8 };
  const body = root.part('body', { turn: [0, -0.6, 0] });
  const skirt = above({ sd, op }, op.blend(0.05, sd.ellipsoid(0, 0.02, 0, 0.62, 0.23, 0.6), sd.ellipsoid(0.1, 0.02, 0.42, 0.25, 0.1, 0.2), sd.ellipsoid(-0.3, 0.02, -0.35, 0.25, 0.1, 0.2)), 0);
  body.add(piece(skirt, SKIRT, { seed: 31, detail: 16, floor: 0, lumps: 1.1, material: MAT }));
  const DC = [0, 0.32, 0];
  const core = op.blend(0.08, sd.ellipsoid(0, 0.3, 0, 0.5, 0.42, 0.47), sd.ellipsoid(-0.12, 0.5, 0.1, 0.28, 0.24, 0.28), sd.ellipsoid(0.16, 0.44, -0.1, 0.26, 0.22, 0.26));
  const specs = [[[0.1, 0.25, 1], 0.075], [[-0.5, 0.3, 0.8], 0.065, true], [[-0.4, 0.7, 0.5], 0.05, true], [[0.55, 0.45, 0.7], 0.055, true], [[-0.85, 0.1, 0.3], 0.05, true], [[0.2, 0.85, 0.3], 0.045, true], [[-0.1, -0.1, 1], 0.045, true], [[0.8, 0.1, 0.4], 0.045, true]];
  const eyed = B.eyed(core, DC, specs, { colour: EYE });
  let dome = above({ sd, op }, eyed.shape, 0.04);
  const mouthC = onSurface(core, DC, [-0.35, -0.25, 0.9], 0);
  dome = op.carve(0.02, dome, sd.ellipsoid(...mouthC, 0.1, 0.045, 0.08));
  body.add(piece(dome, TEAL, { seed: 32, detail: 14, lumps: 0.9, dents: 1, material: MAT }));
  body.add(piece(sd.ellipsoid(...B.add(mouthC, [0, 0, -0.04]), 0.09, 0.035, 0.05), MAW, { seed: 33, detail: 64, lumps: 0.2, dents: 0, material: MAT }));
  for (const b of eyed.beads) body.add(b);
  body.add(piece(eyed.balls, EYE, { seed: 37, detail: 44, lumps: 0, dents: 0, material: { detail: 0.4, prints: 0.1, shine: 0.95, scale: 5, wax: 0.3, tint: 0.2 } }));
  body.add(piece(B.fold(core, DC, B.ring(-2.6, 0.2, 6, -0.25), 0.07, 0.05, 0.02), PURPLE, { seed: 35, detail: 29, lumps: 0.6, material: MAT }));
  // a short raised pseudopod on top, leaning forward
  const pod = body.part('pod', { at: [0.05, 0.62, -0.02] }).bend({ bones: 3 });
  pod.add(piece(B.pseudopod([[0.05, 0.58, -0.02], [0.04, 0.72, 0.04], [0.02, 0.82, 0.14], [0.0, 0.86, 0.24]], 0.11, 0.065), TEAL, { seed: 36, detail: 27, lumps: 0.8, material: MAT }));
  pod.attach('Strike', [0, 0.88, 0.3]);
  body.attach('Core', [0, 0.35, 0]);
  return {
    poses: {
      lean: { body: { turn: [0.12, 0, 0], squash: 0.9 }, pod: { bend: [-0.35, 0, 0] } },
      stretch: { body: { turn: [0.2, 0, 0], squash: 1.06 }, pod: { bend: [-0.6, 0, 0.1] } },
      gather: { body: { turn: [0.05, 0, 0], squash: 0.85 }, pod: { bend: [-0.2, 0, -0.1] } },
    },
    clips: { slide: { loop: true, keys: [[0, 'lean'], [2, 'stretch'], [4, 'lean'], [6, 'gather'], [8, 'lean']] } },
  };
}
