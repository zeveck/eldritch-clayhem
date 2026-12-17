// fight/horror/shub.js: "The Goat with a Thousand Young". Same structure as cthulhu.js.
//  1 (0–60)    B dark wood.
//  2 (60–130)  P roots erupt round the victim; V hit frame green tint.
//  3 (130–200) P leaves sprout at V's Head.
//  4 (200–300) V shrinks into P clay pot; V head-crop set on the sapling.
//  5 (300–360) C horror clip laughs (frames 0–4, then 3–4 ping-pong); P goat kids bounce past.

const GREEN = '#6fbf4a';
const LEAVES = (at, on, dy = 0) => [
  { k: 'prop', at, name: 'leaf', clip: 'still', frame: 0, on, x: -14, y: -18 + dy, rot: -0.7, h: [[at[0], 0], [at[0] + 20, 46], [at[0] + 25, 40]] },
  { k: 'prop', at, name: 'leaf', clip: 'still', frame: 0, on, x: 2, y: -26 + dy, rot: 0.05, h: [[at[0], 0], [at[0] + 25, 52], [at[0] + 30, 46]] },
  { k: 'prop', at, name: 'leaf', clip: 'still', frame: 0, on, x: 16, y: -16 + dy, rot: 0.75, face: -1, h: [[at[0], 0], [at[0] + 30, 44], [at[0] + 35, 38]] },
];
export default {
  god: 'shub',
  name: 'The Goat with a Thousand Young',
  len: 360,
  bg: 'horror-shub',
  beats: [[0, 60, 'B dark wood'], [60, 130, 'P roots, V green tint'], [130, 200, 'P leaves at Head'], [200, 300, 'V into P pot; V head-crop on the sapling'], [300, 360, 'C laughs, P goat kids']],
  sheetT: 359,
  sfx: [[1, 'shub-horror'], [62, 'shub-sp3'], [205, 'horror-hit'], [304, 'bleat'], [322, 'horror-sting'], [334, 'bleat']],
  warp: {
    swirl: [[0, 0.35], [40, 0]],
    chroma: [[0, 3], [60, 2], [360, 2]],
    fisheye: [[200, 0], [225, 0.35], [255, 0.35], [265, 0]],
    ripple: [[250, 0], [255, 1], [275, 0]],
    vignette: [[0, 0.7], [300, 0.7], [310, 0.5]],
  },
  cine: {
    victim: { clip: 'hit', frame: 2, treat: [['tint', GREEN, [[10, 0], [45, 0.7]]]], wobble: 0.03 },
    extra: [{ k: 'prop', at: [10, 90], name: 'roots', clip: 'grow', from: 12, h: 260, x: 860, y: 628 }],
  },
  layers: [
    { k: 'bg', at: [0, 360], a: [[0, 0], [25, 1]], s: 1.04, dark: 0.12 },
    // C: Shub-Niggurath waits in the gloom, then laughs in beat 5
    { k: 'caster', at: [0, 300], clip: 'idle', frames: 'loop', every: 8, x: 320, y: 625, treat: [['dark', 0.55]] },
    { k: 'caster', at: [300, 360], clip: 'horror', frames: [0, 1, 2, 3, 4, 3, 4, 3, 4, 3, 4, 3], every: 5, x: 320, y: 625 },
    // P: roots behind and in front of the victim
    { k: 'prop', at: [60, 200], name: 'roots', clip: 'grow', from: 64, h: 220, x: 890, y: 622, face: -1 },
    { k: 'victim', id: 'v', at: [0, 200], clip: 'hit', frames: [0, 1, 2], every: 6, x: 860, y: 620, wobble: 0.03,
      treat: [['tint', GREEN, [[60, 0], [130, 0.7]]]] },
    { k: 'prop', at: [60, 200], name: 'roots', clip: 'grow', from: 60, h: 270, x: 850, y: 630 },
    ...LEAVES([130, 200], 'v.Top', 20),
    // beat 4: the victim shrinks down into the pot, then its head sprouts on the sapling
    { k: 'victim', at: [200, 250], clip: 'hit', frame: 2, treat: [['tint', GREEN, 0.7]], x: 860, y: [[200, 620], [245, 585]], s: [[200, 1], [245, 0.12]], wobble: 0.05 },
    { k: 'prop', id: 'pot', at: [200, 360], name: 'pot', clip: 'still', frame: 0, x: 860, y: 625, h: 210, sy: [[200, 0.2], [205, 1.15], [210, 0.95], [215, 1]] },
    { k: 'victim', id: 'v', at: [250, 360], clip: 'idle', frame: 0, crop: 'head', fit: 130, treat: [['tint', GREEN, 0.45]], on: 'pot.Sapling', x: 0, y: [[250, 20], [265, -30], [270, -24]], wobble: 0.02 },
    ...LEAVES([255, 360], 'v.Head', -30),
    // P: goat kids bounce past
    { k: 'prop', at: [300, 360], name: 'goat-kid', clip: 'bounce', loop: true, h: 90, x: [[300, 160], [360, 790]], y: 640 },
    { k: 'prop', at: [312, 360], name: 'goat-kid', clip: 'bounce', loop: true, phase: 3, h: 80, x: [[312, 160], [360, 660]], y: 655 },
    { k: 'prop', at: [324, 360], name: 'goat-kid', clip: 'bounce', loop: true, phase: 5, h: 96, x: [[324, 160], [360, 540]], y: 668 },
    { k: 'caption', at: [322, 360] },
  ],
};
