// fight/horror/dagon.js: "Y'ha-nthlei". Same structure as cthulhu.js (the template).
//  1 (0–60)    B abyss; FX waterline rises across the screen with a wave shader.
//  2 (60–120)  P clay eyes ×20 open and blink in the dark.
//  3 (120–200) C horror clip (frames 0–8).
//  4 (200–300) V hit frame sea-green tint, bobbing on twos at the waterline; FX fish-eye and code bubbles.
//  5 (300–360) V sinks below the waterline; P Deep One head pops up in its place; honk.

const SEA = '#3fae94';
export default {
  god: 'dagon',
  name: "Y'ha-nthlei",
  len: 360,
  bg: 'horror-dagon',
  beats: [[0, 60, 'B, FX waterline'], [60, 120, 'P eyes ×20'], [120, 200, 'C horror clip'], [200, 300, 'V sea-green, bobbing, FX fish-eye + bubbles'], [300, 360, 'V sinks, P Deep One head, honk']],
  sheetT: 359,
  sfx: [[1, 'dagon-horror'], [205, 'horror-hit'], [312, 'honk'], [326, 'horror-sting']],
  warp: {
    ripple: [[0, 0.7], [60, 0.3], [300, 0.3], [310, 1], [340, 0.3]],
    fisheye: [[200, 0], [215, 0.55], [295, 0.55], [310, 0.15]],
    chroma: [[0, 4], [60, 2], [360, 2]],
    vignette: [[0, 0.55], [60, 0.75], [120, 0.75], [140, 0.55]],
  },
  cine: {
    victim: { clip: 'hit', frame: 2, treat: [['tint', SEA, [[0, 0], [40, 0.7]]]], y: [[0, 620], [40, 560]], bob: 10, wobble: 0.03 },
  },
  layers: [
    { k: 'bg', at: [0, 360], a: [[0, 0], [20, 1]], s: 1.04, dark: [[60, 0], [70, 0.6], [120, 0.6], [140, 0.15]] },
    { k: 'fx', fx: 'eyes', at: [60, 200], a: [[60, 1], [180, 1], [200, 0]],
      spots: [[90, 120, 56], [210, 70, 40], [330, 150, 48], [460, 90, 60], [590, 60, 38], [700, 140, 52], [820, 80, 44], [950, 130, 58], [1080, 70, 42], [1190, 150, 50],
        [140, 260, 46], [280, 300, 36], [520, 250, 44], [650, 290, 34], [760, 230, 40], [1010, 260, 48], [1140, 300, 38], [60, 400, 40], [1230, 420, 44], [400, 380, 30]] },
    // C: Dagon lurks, then the horror clip (frames 0–8) in beat 3
    { k: 'caster', at: [0, 120], clip: 'idle', frames: 'loop', every: 7, x: 320, y: 625 },
    { k: 'caster', at: [120, 200], clip: 'horror', frames: [0, 1, 2, 3, 4, 5, 6, 7, 8], every: 6, x: 320, y: 625 },
    { k: 'caster', at: [200, 360], clip: 'victory', frames: 'loop', x: 320, y: 625 },
    // V: dazed, then sea-green, floating up and bobbing at the waterline, then sinking
    { k: 'victim', id: 'v', at: [0, 200], clip: 'hit', frames: [0, 1, 2], every: 6, x: 860, y: 620, wobble: 0.04 },
    { k: 'victim', id: 'v', at: [200, 300], clip: 'hit', frame: 2, treat: [['tint', SEA, [[200, 0], [240, 0.75]]]], x: 860, by: 'Core', y: [[200, 520], [240, 445]], bob: 10, wobble: 0.03 },
    { k: 'victim', at: [300, 360], clip: 'hit', frame: 3, treat: [['tint', SEA, 0.8]], x: 860, by: 'Core', y: [[300, 445], [345, 585]], a: [[300, 1], [345, 0.85]], rot: 0.15, pivot: 150 },
    // P: the Deep One head pops up where the victim went down
    { k: 'prop', at: [310, 360], name: 'deep-one-head', clip: 'pop', from: 312, h: 160, x: 860, y: 448 },
    { k: 'fx', fx: 'water', at: [0, 360], level: [[0, 740], [60, 430]] },
    { k: 'fx', fx: 'bubbles', at: [200, 360], x: 860, y: 640, n: 16 },
    { k: 'caption', at: [326, 360] },
  ],
};
