// fight/horror/elderthing.js: "Frozen Aeons". Same structure as cthulhu.js.
//  1 (0–60)    B ice cavern; FX code snow.
//  2 (60–140)  V hit frame frost ramp (blue-white); P ice block over it at 75% alpha.
//  3 (140–220) C horror clip with P calipers at Strike_L, measuring.
//  4 (220–300) cut: darkened B; P museum shelf; the ice-block victim at 40% on it.
//  5 (300–360) FX label card "Specimen: <name>. Pleistocene?"

const FROZEN = [['frost', 1]];
export default {
  god: 'elderthing',
  name: 'Frozen Aeons',
  len: 360,
  bg: 'horror-elderthing',
  beats: [[0, 60, 'B ice cavern, FX snow'], [60, 140, 'V frost ramp, P ice block 75%'], [140, 220, 'C horror clip + P calipers'], [220, 300, 'cut: P shelf, the block at 40%'], [300, 360, 'FX label card']],
  sheetT: 359,
  sfx: [[1, 'elderthing-horror'], [64, 'horror-hit'], [168, 'rotation-tick'], [180, 'rotation-tick'], [192, 'rotation-tick'], [221, 'clay-wipe'], [302, 'horror-sting']],
  warp: {
    chroma: [[0, 2], [60, 4], [140, 2]],
    fisheye: [[60, 0], [80, 0.25], [120, 0]],
    invert: [[218, 0], [220, 0.8], [226, 0]],
    vignette: [[0, 0.5], [220, 0.5], [230, 0.75]],
  },
  cine: {
    victim: { clip: 'hit', frame: 2, treat: [['frost', [[5, 0], [50, 1]]]] },
    extra: [{ k: 'prop', at: [30, 90], name: 'ice', clip: 'still', frame: 0, h: 430, x: 860, y: 630, a: [[30, 0], [55, 0.6]] }],
  },
  layers: [
    { k: 'bg', at: [0, 220], a: [[0, 0], [25, 1]], s: 1.04 },
    { k: 'caster', at: [0, 140], clip: 'idle', frames: 'loop', every: 5, x: 400, y: 625 },
    { k: 'caster', id: 'c', at: [140, 220], clip: 'horror', frames: [0, 1, 2, 3, 4, 5, 6, 7, 6, 7, 6, 7], every: 6, x: [[140, 400], [170, 470]], y: 625 },
    { k: 'victim', at: [0, 60], clip: 'hit', frames: [0, 1, 2], every: 6, x: 860, y: 620, wobble: 0.04 },
    { k: 'victim', at: [60, 220], clip: 'hit', frame: 2, treat: [['frost', [[60, 0], [110, 1]]]], x: 860, y: 620 },
    { k: 'prop', at: [60, 220], name: 'ice', clip: 'still', frame: 0, h: 430, x: 860, y: 630, a: [[60, 0], [100, 0.75]], sy: [[60, 0.3], [70, 1.05], [75, 1]] },
    { k: 'prop', at: [170, 220], name: 'calipers', clip: 'still', frame: 0, h: 180, on: 'c.Strike_L', by: 'Grip', x: 0, y: 0, rot: [[170, 0.5], [185, 0.2], [200, 0.45], [215, 0.25]] },
    { k: 'fx', fx: 'snow', at: [0, 220], a: 0.9 },
    // beat 4: the museum (the cavern, darkened), the shelf, the specimen at 40%
    { k: 'bg', at: [220, 360], s: 1.1, dark: [[220, 0.85], [235, 0.62]] },
    { k: 'prop', id: 'shelf', at: [220, 360], name: 'shelf', clip: 'still', frame: 0, h: 460, x: 640, y: 660 },
    { k: 'victim', at: [220, 360], clip: 'hit', frame: 2, treat: FROZEN, on: 'shelf.Shelf', x: 0, y: -2, s: 0.4, norm: 320 },
    { k: 'prop', at: [220, 360], name: 'ice', clip: 'still', frame: 0, on: 'shelf.Shelf', x: 0, y: 4, h: 172, a: 0.72 },
    { k: 'fx', fx: 'label', at: [300, 360], on: 'shelf.Label', x: 0, y: 26 },
    { k: 'caption', at: [302, 360] },
  ],
};
