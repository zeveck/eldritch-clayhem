// fight/horror/nyarlathotep.js: "The Haunter of the Dark". Same structure as cthulhu.js.
//  1 (0–40)    FX lights out.
//  2 (40–100)  P trapezohedron + G glow; FX three burning eyes.
//  3 (100–200) P marionette cross-bar above V; FX strings to V's Head and hands; V idle lit from below, jerking on twos.
//              C horror frames 6–8 (fingers hooked, working the strings).
//  4 (200–320) C `walkoff` (the bar at RightHand) walks offstage; V follows, dangling.
//  5 (320–360) B steeple, empty; the eyes close.
// The 9×9 check uses frame 226 (sheetT): the last beat is empty by design.

const LIT = [['under', 1]];
export default {
  god: 'nyarlathotep',
  name: 'The Haunter of the Dark',
  len: 360,
  bg: 'horror-nyarlathotep',
  beats: [[0, 40, 'FX lights out'], [40, 100, 'P trapezohedron + G glow, FX eyes'], [100, 200, 'P cross-bar, FX strings, V lit from below, jerking'], [200, 320, 'C walkoff, V dangles after'], [320, 360, 'B empty, the eyes close']],
  sheetT: 226,
  sfx: [[1, 'nyarlathotep-horror'], [42, 'horror-hit'], [104, 'rotation-tick'], [124, 'rotation-tick'], [144, 'rotation-tick'], [164, 'rotation-tick'], [322, 'horror-sting']],
  warp: {
    invert: [[40, 0], [42, 0.9], [47, 0], [120, 0], [121, 0.6], [124, 0]],
    chroma: [[0, 2], [40, 5], [60, 2]],
    swirl: [[200, 0], [260, 0.22], [320, 0]],
    vignette: [[0, 0.5], [40, 0.85], [320, 0.85], [345, 0.6]],
  },
  cine: {
    victim: { clip: 'idle', frame: 0, treat: [['under', [[0, 0], [30, 1]]]], jerk: 0.07 },
  },
  layers: [
    { k: 'bg', at: [0, 360], s: 1.04, dark: [[0, 0], [30, 0.86], [320, 0.86], [345, 0.4]] },
    { k: 'victim', at: [0, 100], clip: 'idle', frames: 'loop', every: 7, x: 860, y: 620, treat: [['under', [[40, 0], [80, 1]]]] },
    { k: 'caster', at: [0, 100], clip: 'horror', frames: [5], x: 400, y: 625 },
    { k: 'fill', at: [0, 60], color: '#06040b', a: [[0, 0], [30, 0.8], [40, 0.8], [60, 0]] },
    // P + G: the Shining Trapezohedron on the steeple's pedestal; FX three burning eyes above
    { k: 'glow', at: [40, 360], img: 'starburst', on: 'tz.Core', x: 0, y: 0, size: [[40, 60], [70, 190], [320, 190], [350, 100]], a: [[40, 0], [55, 0.5], [320, 0.5], [350, 0.25]], pulse: true, filter: 'sepia(1) saturate(5) hue-rotate(-35deg)' },
    { k: 'prop', id: 'tz', at: [40, 360], name: 'trapezohedron', clip: 'still', frame: 0, x: 640, y: 545, h: [[40, 0], [55, 96], [60, 86]] },
    { k: 'fx', fx: 'eyes3', at: [40, 360], x: 640, y: 200, size: 28, open: [[40, 0], [70, 1], [330, 1], [350, 0]] },
    // beat 3: the marionette
    { k: 'caster', at: [100, 200], clip: 'horror', frames: [6, 7, 8, 7, 8, 6, 7, 8, 7, 8], every: 10, x: 400, y: 625, treat: [['under', 0.6]] },
    { k: 'prop', id: 'bar', at: [100, 200], name: 'crossbar', clip: 'still', frame: 0, h: 200, x: 860, y: [[100, -60], [125, 160]], rot: [[125, 0], [135, 0.08], [145, -0.06], [155, 0.1], [165, -0.05], [175, 0.07], [190, -0.04]] },
    { k: 'victim', id: 'v', at: [100, 200], clip: 'idle', frame: 0, treat: LIT, x: 860, y: [[100, 620], [130, 620], [140, 600], [150, 620], [165, 596], [180, 620]], jerk: 0.09 },
    // beat 4: the walk offstage, the victim dangling from the bar at RightHand
    { k: 'caster', id: 'c', at: [200, 320], clip: 'walkoff', frames: 'loop', face: -1, x: [[200, 430], [320, -200]], y: 625, treat: [['under', 0.5]] },
    { k: 'prop', id: 'bar', at: [200, 320], name: 'crossbar', clip: 'still', frame: 0, h: 180, a: 0, on: 'c.RightHand', by: 'Grip', x: 0, y: 0, rot: [[200, 0], [220, 0.1], [240, -0.08], [260, 0.12], [280, -0.06], [300, 0.1]] },
    { k: 'victim', id: 'v', at: [200, 320], clip: 'idle', frame: 0, treat: LIT, on: 'bar.StringHead', by: 'Head', x: 120, y: 60, s: 0.7, norm: 300, jerk: 0.14, pivot: 220 },
    { k: 'fx', fx: 'strings', at: [100, 320], from: 'bar', to: 'v' },
    { k: 'prop', at: [200, 320], name: 'crossbar', clip: 'still', frame: 0, h: 180, on: 'c.RightHand', by: 'Grip', x: 0, y: 0, rot: [[200, 0], [220, 0.1], [240, -0.08], [260, 0.12], [280, -0.06], [300, 0.1]] },
    { k: 'caption', at: [322, 360] },
  ],
};
