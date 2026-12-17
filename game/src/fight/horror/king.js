// fight/horror/king.js: "Carcosa". Same structure as cthulhu.js.
//  1 (0–60)    P theatre curtain drops (one half, drawn twice, mirrored); B Carcosa stage, twin suns.
//  2 (60–140)  V idle on stage; P pallid mask at Head.
//  3 (140–240) V nods off (code tilt on twos); FX black stars rise.
//  4 (240–320) P curtain closes.
//  5 (320–360) C horror clip: the King bows in front of the curtain (frames 9, 10, 10, 11: `bow` in moves/king.js).
// The 9×9 check uses frame 236 (sheetT): the curtain hides the victim in the last beat by design.

// One curtain half: anchor x so its InnerEdge sits at `edge` (open: the sides; closed: the middle).
const HALF = (at, clip, xl, extra = {}) => [
  { k: 'prop', at, name: 'curtain', clip, h: 720, x: xl, y: 742, ...extra },
  { k: 'prop', at, name: 'curtain', clip, h: 720, x: xl.map ? xl.map(([t, v]) => [t, 1280 - v]) : 1280 - xl, y: 742, face: -1, ...extra },
];
const OPEN = -250, SHUT = 322;
export default {
  god: 'king',
  name: 'Carcosa',
  len: 360,
  bg: 'horror-king',
  beats: [[0, 60, 'P curtain drops, B Carcosa'], [60, 140, 'V on stage, P pallid mask'], [140, 240, 'V nods off, FX black stars'], [240, 320, 'P curtain closes'], [320, 360, 'C the King bows']],
  sheetT: 236,
  sfx: [[1, 'king-horror'], [82, 'horror-hit'], [242, 'clay-wipe'], [326, 'horror-sting']],
  warp: {
    chroma: [[0, 2], [60, 2], [140, 3]],
    swirl: [[140, 0], [230, 0.3], [245, 0]],
    hue: [[140, 0], [240, 0.06], [245, 0]],
    vignette: [[0, 0.6], [360, 0.6]],
    tint: [0.88, 0.72, 0.2, 0.07],
  },
  cine: {
    victim: { id: 'cv', clip: 'idle', frames: 'loop', every: 7, x: 640, rot: [[30, 0], [50, 0.1], [60, 0.06], [75, 0.16]], pivot: 0 },
    extra: [{ k: 'prop', at: [20, 90], name: 'pallid-mask', clip: 'still', frame: 0, on: 'cv.Head', by: 'Core', x: 0, y: 0, h: [[20, 10], [30, 96], [35, 84]] }],
  },
  layers: [
    { k: 'bg', at: [0, 360], s: 1.04, a: [[0, 0], [20, 1]] },
    { k: 'victim', id: 'v', at: [0, 300], clip: 'idle', frames: 'loop', every: 7, x: 640, y: 628,
      rot: [[140, 0], [150, 0.1], [165, 0.05], [180, 0.2], [195, 0.14], [215, 0.32], [230, 0.27], [240, 0.4]], pivot: 0 },
    { k: 'prop', at: [80, 300], name: 'pallid-mask', clip: 'still', frame: 0, on: 'v.Head', by: 'Core', x: 0, y: 0, h: [[80, 10], [90, 96], [95, 84]] },
    { k: 'fx', fx: 'blackstars', at: [140, 320], a: [[140, 0], [160, 1]] },
    // P: the curtain drops at the sides, then closes in the middle
    ...HALF([0, 240], 'drop', OPEN, { y: [[0, -10], [25, 742]], from: 25 }),
    ...HALF([240, 360], 'close', [[240, OPEN], [285, SHUT]], { from: 240, every: 10 }),
    // C: the King bows in front of the closed curtain
    { k: 'caster', at: [320, 360], clip: 'horror', frames: 'bow', every: 10, x: 640, y: 640 },
    { k: 'caption', at: [326, 360] },
  ],
};
