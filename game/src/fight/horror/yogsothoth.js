// fight/horror/yogsothoth.js: "Through the Gate". Same structure as cthulhu.js.
//  1 (0–60)    B iridescent spheres; C horror clip (frames 0–7).
//  2 (60–160)  V idle copied ×6 in a ring, each treated: shrink 0.5 (a child), sepia + slump (old age),
//              stone (fossil), invert, two hue rolls.
//  3 (160–260) the ring turns and folds inward; the copies shrink into P orb.
//  4 (260–330) the orb shrinks to a point.
//  5 (330–360) FX flash; "HORROR!"
// The 9×9 check uses frame 150 (sheetT): the last beat is a flash by design.

export default {
  god: 'yogsothoth',
  name: 'Through the Gate',
  len: 360,
  bg: 'horror-yogsothoth',
  beats: [[0, 60, 'B spheres, C horror clip'], [60, 160, 'V ×6 ring, each treated'], [160, 260, 'the ring folds into P orb'], [260, 330, 'the orb shrinks to a point'], [330, 360, 'FX flash, HORROR!']],
  sheetT: 150,
  sfx: [[1, 'yogsothoth-horror'], [62, 'horror-hit'], [262, 'clay-wipe'], [330, 'horror-sting']],
  warp: {
    hue: [[60, 0], [160, 0.35], [260, 1]],
    kaleido: [[160, 0], [185, 0.6], [245, 0.6], [260, 0]],
    swirl: [[0, 0.3], [40, 0], [160, 0], [250, 0.8], [330, 0]],
    fisheye: [[260, 0], [325, 0.6], [334, 0]],
    chroma: [[0, 3], [330, 3], [334, 8], [350, 2]],
    vignette: [[0, 0.5], [360, 0.5]],
  },
  cine: { victim: { clip: 'hit', frame: 2, s: [[0, 1], [40, 0.5]], wobble: 0.03 } },
  layers: [
    { k: 'bg', at: [0, 360], s: [[0, 1.04], [360, 1.14]], a: [[0, 0], [20, 1]] },
    { k: 'glow', at: [160, 345], img: 'portal', x: 740, y: 340, size: [[160, 40], [250, 340], [325, 20]], a: [[160, 0], [190, 0.55]], pulse: true, comp: 'screen' },
    { k: 'caster', at: [0, 60], clip: 'horror', frames: [0, 1, 2, 3, 4, 5, 6, 7], every: 7, x: 280, y: 625 },
    { k: 'caster', at: [60, 360], clip: 'idle', frames: 'loop', every: 5, x: 280, y: 625 },
    { k: 'victim', at: [0, 75], clip: 'hit', frames: [0, 1, 2], every: 6, x: 860, y: 620, wobble: 0.04, a: [[55, 1], [75, 0]] },
    // V ×6: the ring of what the victim was, will be, and never was
    { k: 'fx', fx: 'ring', at: [60, 262], x: 740, y: 330, r: [[60, 0], [85, 215], [160, 215], [255, 8]], turn: [[60, 0], [160, 1.05], [260, 5]], s: [[60, 0.62], [160, 0.62], [255, 0.05]],
      copies: [
        { s: 0.5, treat: [], at: 0 },
        { treat: ['sepia'], rot: 0.35, at: 6 },
        { treat: ['stone'], at: 12 },
        { treat: ['invert'], at: 18 },
        { treat: [['hue', 120]], at: 24 },
        { treat: [['hue', 240]], at: 30 },
      ] },
    { k: 'prop', at: [160, 330], name: 'orb', clip: 'still', frame: 0, x: 740, y: 330, by: 'Core', h: [[160, 0], [210, 60], [255, 130], [262, 120], [325, 4]] },
    { k: 'fx', fx: 'flash', at: [328, 352], a: [[328, 0], [332, 1], [352, 0]] },
    { k: 'caption', at: [330, 360] },
  ],
};
