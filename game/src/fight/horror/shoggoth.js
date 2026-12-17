// fight/horror/shoggoth.js: "At the Mountains of Madness". Same structure as cthulhu.js.
//  1 (0–60)    B ruined Antarctic city.
//  2 (60–120)  C horror clip lunges; the Shoggoth sprite grows to 1.6× over the victim.
//  3 (120–220) V hit frame tinted, wobbling, seen through the Shoggoth at 60% alpha.
//  4 (220–280) P clay lump squeezed out (squash clip).
//  5 (280–360) the lump cross-fades to V idle squashed to 0.6 height; FX dizzy spiral.

const TEAL = '#4fb3a6';
export default {
  god: 'shoggoth',
  name: 'At the Mountains of Madness',
  len: 360,
  bg: 'horror-shoggoth',
  beats: [[0, 60, 'B ruined city'], [60, 120, 'C lunges, grows 1.6×'], [120, 220, 'V tinted, wobbling, through C at 60%'], [220, 280, 'P lump squeezed out'], [280, 360, 'V squashed 0.6, FX dizzy spiral']],
  sheetT: 359,
  sfx: [[1, 'shoggoth-horror'], [118, 'horror-hit'], [226, 'squelch'], [284, 'squelch'], [300, 'horror-sting']],
  warp: {
    chroma: [[0, 3], [120, 3], [140, 6], [220, 6], [230, 2]],
    swirl: [[120, 0], [140, 0.5], [210, 0.5], [225, 0], [290, 0], [310, 0.25], [360, 0.2]],
    fisheye: [[60, 0], [115, 0.35], [125, 0.1]],
    vignette: [[0, 0.55], [120, 0.8], [220, 0.8], [240, 0.5]],
  },
  cine: { victim: { clip: 'hit', frame: 2, treat: [['tint', TEAL, [[5, 0], [40, 0.6]]]], wobble: [[0, 0.02], [30, 0.1]] } },
  layers: [
    { k: 'bg', at: [0, 360], a: [[0, 0], [25, 1]], s: 1.04 },
    { k: 'caster', at: [0, 60], clip: 'idle', frames: 'loop', every: 5, x: 380, y: 625 },
    { k: 'victim', at: [0, 120], clip: 'hit', frames: [0, 1, 2], every: 6, x: 860, y: 620, wobble: 0.04 },
    { k: 'victim', at: [120, 220], clip: 'hit', frame: 2, treat: [['tint', TEAL, [[120, 0.2], [180, 0.65]]]], x: 860, y: 620, s: [[120, 1], [215, 0.7]], wobble: 0.1 },
    // C: the lunge and the grow-over, then the engulf seen at 60%
    { k: 'caster', at: [60, 120], clip: 'horror', frames: [0, 1, 2, 3, 4, 5, 5, 6], every: 7, x: [[60, 380], [100, 420], [120, 690]], s: [[60, 1], [100, 1.1], [120, 1.6]] },
    { k: 'caster', at: [120, 220], clip: 'horror', frames: [6, 7], loop: true, every: 10, x: 690, s: 1.6, a: 0.6, wobble: 0.04 },
    { k: 'caster', at: [220, 280], clip: 'horror', frames: [8, 9, 10, 11], every: 12, x: [[220, 690], [275, 380]], s: [[220, 1.6], [275, 1]] },
    { k: 'caster', at: [280, 360], clip: 'idle', frames: 'loop', every: 5, x: 380, y: 625 },
    // P: the lump squeezed out, which turns back into the (squashed) victim
    { k: 'prop', at: [220, 300], name: 'lump', clip: 'squash', from: 226, every: 6, x: [[220, 820], [240, 880]], y: 626, h: 130, a: [[280, 1], [300, 0]] },
    { k: 'victim', id: 'v', at: [280, 360], clip: 'idle', frame: 0, treat: [['tint', TEAL, 0.3]], x: 880, y: 622, sy: [[280, 0.4], [290, 0.68], [295, 0.6]], sx: [[280, 1.4], [295, 1.2]], a: [[280, 0], [300, 1]] },
    { k: 'fx', fx: 'spiral', at: [292, 360], on: 'v.Head', x: 0, y: -46, r: 56 },
    { k: 'caption', at: [300, 360] },
  ],
};
