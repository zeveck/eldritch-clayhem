// fight/horror/cthulhu.js: "The Stars Are Right" (the template for the other 8).
// A data timeline in sim frames (360f). The sim only counts frames; the
// renderer (render/horror.js) plays the layers. Victim-agnostic: the victim is
// drawn from its own sprite plus fx/treat.js treatments.
//
// Layer keys: k (bg | fill | caster | victim | prop | glow | fx | caption),
// at [t0, t1), id, x, y, s, sx, sy, rot, a, pivot (numbers or [[t, v], …]
// keyframes, played on twos), clip, frame | frames (+ every, from, loop),
// treat (fx/treat.js ops), wobble / bob / jerk (on twos), crop: 'head', fit,
// on: 'id.Point' (x, y become offsets from that attach point), h (prop
// height px), face (1 = toward the victim for the caster, -1 for the victim).
// Stage px with the caster on the left (mirrored when it fought from the right);
// floor y 620.
//
// Beats:
//  1 (0–60)    B tilting R'lyeh fades in, FX angled shear warp.
//  2 (60–120)  C horror clip reaches (frames 6–8); P giant palm descends.
//  3 (120–180) V hit frame shrinks on twos to 20%, set in the palm.
//  4 (180–240) P palm closes, FX kaleidoscope.
//  5 (240–360) P palm opens on P pedestal; V idle frame 0 in stone at 20% on it; caption.

export default {
  god: 'cthulhu',
  name: 'The Stars Are Right',
  len: 360,
  bg: 'horror-cthulhu',
  beats: [[0, 60, 'B, FX shear'], [60, 120, 'C reach, P palm descends'], [120, 180, 'V shrinks into the palm'], [180, 240, 'P palm closes, FX kaleidoscope'], [240, 360, 'P pedestal, V stone statuette, caption']],
  sheetT: 359,
  sfx: [[1, 'cthulhu-horror'], [178, 'horror-hit'], [262, 'horror-sting']],
  warp: {
    swirl: [[0, 0], [15, 0.6], [60, 0.2], [90, 0]],
    chroma: [[0, 6], [60, 2], [175, 2], [185, 6], [240, 4], [250, 1]],
    fisheye: [[60, 0], [100, 0.3], [175, 0.3], [180, 0]],
    kaleido: [[180, 0], [190, 1], [230, 1], [240, 0]],
    hue: [[180, 0], [239, 0.5], [240, 0]],
    invert: [[238, 0], [240, 1], [246, 0]],
    vignette: [[0, 0.6], [240, 0.6], [260, 0.4]],
  },
  // The non-lethal Horror (90f): beat 1, and the first victim treatment (the shrink), then snap back.
  cine: { victim: { clip: 'hit', frame: 2, s: [[0, 1], [25, 1], [65, 0.45]], wobble: 0.05 } },
  layers: [
    { k: 'bg', at: [0, 240], a: [[0, 0], [30, 1]], s: 1.14, rot: [[0, 0], [60, -0.06]], shear: [[0, 0], [25, 0.16], [60, 0.07], [180, 0.07], [240, 0.12]] },
    { k: 'bg', at: [240, 360], s: 1.04, dark: [[240, 0.55], [265, 0.12]] },
    // C: the caster (left), facing the victim
    { k: 'caster', at: [0, 60], clip: 'horror', frame: 5, x: 330, y: 625 },
    { k: 'caster', at: [60, 180], clip: 'horror', frames: [6, 7, 8, 8, 7, 8, 8, 8, 7, 8, 8, 8], every: 10, x: 330, y: 625 },
    { k: 'caster', at: [180, 240], clip: 'horror', frames: [9, 10, 11], every: 10, x: 330, y: 625 },
    { k: 'caster', at: [240, 360], clip: 'victory', frames: 'loop', x: 330, y: 625 },
    // P: the giant palm descends (open), behind the victim
    { k: 'prop', id: 'palm', at: [60, 180], name: 'palm', clip: 'open', frame: 3, h: 600, x: 850, y: [[60, -130], [110, 700]] },
    // V: dazed, then shrinking on twos into the palm
    { k: 'victim', at: [0, 120], clip: 'hit', frames: [0, 1, 2], every: 6, x: 860, y: 620, wobble: 0.04 },
    { k: 'victim', at: [120, 196], clip: 'hit', frame: 2, on: 'palm.Palm', x: 0, y: [[120, 108], [175, 0]], s: [[120, 1], [175, 0.2]], wobble: 0.05 },
    // P: the palm closes over it (in front), lifting
    { k: 'prop', at: [180, 240], name: 'palm', clip: 'close', frames: [0, 1, 2, 3], from: 182, h: 600, x: 850, y: [[180, 700], [200, 700], [240, 640]] },
    // beat 5: the pedestal, the stone statuette, the palm opening and lifting away
    { k: 'glow', at: [250, 360], img: 'starburst', on: 'ped.Top', y: -40, size: [[250, 120], [290, 280]], a: 0.25, pulse: true },
    { k: 'prop', id: 'ped', at: [240, 360], name: 'pedestal', clip: 'still', frame: 0, h: 150, x: 860, y: 620 },
    { k: 'victim', at: [240, 360], clip: 'idle', frame: 0, treat: ['stone'], on: 'ped.Top', x: 0, y: 2, s: 0.3, norm: 340 },
    { k: 'prop', at: [240, 330], name: 'palm', clip: 'open', frames: [0, 1, 2, 3], from: 250, h: 600, on: 'ped.Top', x: -10, y: [[240, 189], [275, 189], [325, -720]] },
    { k: 'caption', at: [262, 360] },
  ],
};
