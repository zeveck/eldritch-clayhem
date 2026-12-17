// fight/horror/migo.js: "The Journey to Yuggoth". Same structure as cthulhu.js.
//  1 (0–60)    B Yuggoth's pink sky and fungal towers.
//  2 (60–120)  C horror clip (frames 0–8); FX spotlight.
//  3 (120–200) V idle desaturated, slumping (code tilt); G mind wisp rises from Head.
//  4 (200–280) P brass cylinder; the wisp flies in; its lights blink; a complaining sound.
//  5 (280–360) the Mi-Go (jump frame 3) carries the cylinder up and away toward P pink planet.

export default {
  god: 'migo',
  name: 'The Journey to Yuggoth',
  len: 360,
  bg: 'horror-migo',
  beats: [[0, 60, 'B Yuggoth'], [60, 120, 'C horror clip, FX spotlight'], [120, 200, 'V desaturated, slumping; G wisp from Head'], [200, 280, 'P cylinder, the wisp flies in'], [280, 360, 'C flies the cylinder to P planet']],
  sheetT: 359,
  sfx: [[1, 'migo-horror'], [124, 'horror-hit'], [246, 'migo-bark'], [282, 'whiff-heavy'], [318, 'horror-sting']],
  warp: {
    chroma: [[0, 3], [60, 2], [120, 4], [200, 2]],
    hue: [[120, 0], [200, 0.08], [280, 0.08], [360, 0]],
    swirl: [[0, 0.3], [30, 0], [280, 0], [320, 0.3], [360, 0.15]],
    vignette: [[0, 0.5], [60, 0.8], [200, 0.8], [220, 0.5]],
  },
  cine: { victim: { clip: 'idle', frame: 0, treat: [['desat', [[10, 0], [50, 1]]]], rot: [[10, 0], [60, 0.3]], sy: [[10, 1], [60, 0.92]] } },
  layers: [
    { k: 'bg', at: [0, 360], a: [[0, 0], [25, 1]], s: 1.04 },
    { k: 'prop', at: [250, 360], name: 'planet', clip: 'still', frame: 0, h: 200, x: 1110, y: 315, a: [[250, 0], [275, 1]] },
    // V: standing, then desaturated and slumping (the mind leaves)
    { k: 'victim', id: 'v', at: [0, 120], clip: 'idle', frames: 'loop', every: 7, x: 860, y: 620 },
    { k: 'victim', id: 'v', at: [120, 360], clip: 'idle', frame: 0, treat: [['desat', [[120, 0], [165, 1]]]], x: 860, y: 620, rot: [[120, 0], [150, 0.15], [170, 0.24], [200, 0.5]], sy: [[120, 1], [200, 0.86]] },
    { k: 'fx', fx: 'spotlight', at: [60, 200], x: 760, y: 430, r: [[60, 700], [80, 420], [180, 420], [200, 800]] },
    // C: the horror clip under the spotlight, then waiting by the cylinder
    { k: 'caster', at: [0, 60], clip: 'idle', frames: 'loop', every: 5, x: 380, y: 625 },
    { k: 'caster', at: [60, 120], clip: 'horror', frames: [0, 1, 2, 3, 4, 5, 6, 7, 8], every: 6, x: 380, y: 625 },
    { k: 'caster', at: [120, 200], clip: 'horror', frames: [7, 8], loop: true, every: 10, x: 380, y: 625 },
    { k: 'caster', at: [200, 280], clip: 'horror', frames: [9, 10, 11], every: 8, x: [[200, 380], [270, 470]], y: 625 },
    // P: the brass cylinder, its lights blinking
    { k: 'prop', at: [200, 280], name: 'cylinder', clip: 'blink', loop: true, h: 120, x: 620, y: 626, a: [[200, 0], [212, 1]], sy: [[240, 1], [245, 1.1], [250, 0.95], [255, 1]] },
    // G: the mind wisp rises from the victim's Head, then flies into the cylinder
    { k: 'glow', at: [130, 200], img: 'wisp', on: 'v.Head', x: 0, y: [[130, 0], [200, -110]], size: [[130, 40], [170, 130]], a: [[130, 0], [145, 1]], pulse: true },
    { k: 'glow', at: [200, 252], img: 'wisp', x: [[200, 860], [240, 622]], y: [[200, 220], [215, 200], [240, 560]], size: [[200, 130], [235, 90], [250, 20]], a: [[240, 1], [252, 0]], pulse: true },
    // C: the Mi-Go (jump frame 3) carries the cylinder up and away toward the planet
    { k: 'caster', id: 'mg', at: [280, 360], clip: 'jump', frames: [2, 3], loop: true, every: 5, x: [[280, 560], [360, 1000]], y: [[280, 625], [360, 300]], s: [[280, 1], [360, 0.45]], rot: -0.15 },
    { k: 'prop', at: [280, 360], name: 'cylinder', clip: 'blink', loop: true, on: 'mg.LeftHand', by: 'Core', x: 0, y: 0, h: [[280, 110], [360, 60]] },
    { k: 'caption', at: [318, 360] },
  ],
};
