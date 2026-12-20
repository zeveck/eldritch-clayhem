// data/gods.js: what the menus know about the cast and the stages (names,
// epithets, style lines, difficulty stars, move names and one-line
// descriptions, strikers, unlock rules, home stages). The fight rules live
// in fight/moves/*.js; this file is only words and pictures for the screens.

import TEXT from '../story-text.js';

// Select-grid order (3×3): the six open gods, then the three story unlocks.
export const ORDER = ['cthulhu', 'dagon', 'shub', 'shoggoth', 'migo', 'elderthing', 'nyarlathotep', 'king', 'yogsothoth'];
export const LOCKABLE = ['nyarlathotep', 'king', 'yogsothoth'];

export const STAGES = {
  rlyeh: { name: "R'lyeh", music: 'rlyeh' },
  innsmouth: { name: 'Innsmouth Harbor', music: 'innsmouth' },
  woods: { name: 'Black Goat Woods', music: 'woods' },
  mountains: { name: 'Mountains of Madness', music: 'mountains' },
  yuggoth: { name: 'Yuggoth', music: 'yuggoth' },
  library: { name: 'Miskatonic Library', music: 'library' },
  church: { name: 'Starry Wisdom Church', music: 'church' },
  carcosa: { name: 'Carcosa', music: 'carcosa' },
  gate: { name: 'The Gate', music: 'gate' },
};
export const STAGE_ORDER = Object.keys(STAGES);
export const stageUrl = (id) => `assets/bg/stage-${id}.jpg`;

const STRIKERS = {
  cthulhu: ['face tentacles', 'right claw', 'left claw, overhead', 'wing buffet, longest reach'],
  dagon: ['right webbed hand', 'left webbed hand', 'tail swing', 'fin-crest headbutt'],
  shub: ['front tentacle', 'front hooves', 'mouth tendrils, big sweep', 'horn ram'],
  shoggoth: ['small pseudopod', 'big pseudopod', 'whole-body slam', 'eye-studded spike'],
  migo: ['right pincer', 'left pincer', 'leg kick', 'wing buffet'],
  elderthing: ['arm tendril', 'fan-wing edge', 'starfish-base stomp', 'star-head'],
  nyarlathotep: ['right hand', 'left hand', 'leg kick', 'shadow tendril'],
  king: ['right sleeve lash', 'left sleeve lash', 'kick under the robe', 'mantle whip, long'],
  yogsothoth: ['small orb', 'medium orb', 'large orb', 'chain of spheres'],
};

// Per god: style line, difficulty (1–5 stars), voice line id, specials by
// clip (special1..3, in the design's table order), Madness and Horror names.
const META = {
  cthulhu: { style: 'Slow and huge: long reach and crushing grabs', stars: 3, voice: 'cthulhu', color: '#7fdcaa',
    specials: [['Tidal Grasp', 'Face tentacles grab the foe and drag it in. Can\'t be broken.'], ["R'lyeh Rising", 'A green-stone monolith erupts. Hits foes out of the air.'], ['Dream-Sending', 'A slow, floating psychic ripple.']],
    madness: ['Call of the Deep', 180], horror: 'The Stars Are Right' },
  dagon: { style: 'A brawler who surges in and keeps swinging', stars: 2, voice: 'dagon', color: '#8fb0d8',
    specials: [['Innsmouth Surge', 'Rides a clay wave forward into a punch.'], ['Esoteric Order', 'Three Deep One heads pop up from puddles. A trap.'], ['Shoal Slap', 'A flurry of fish projectiles.']],
    madness: ['The Innsmouth Look', 90], horror: "Y'ha-nthlei" },
  shub: { style: 'Keeps foes away with her monstrous young', stars: 4, voice: 'shub-niggurath', color: '#b48ad8',
    specials: [['Dark Young', 'A hooved tree-minion stomps forward.'], ['Thousand Young', 'Goat kids bounce across the floor.'], ['Root of the Wood', 'Roots erupt under the foe at range.']],
    madness: ['Iä! Iä!', 180], horror: 'The Goat with a Thousand Young' },
  shoggoth: { style: 'Fast and relentless: keeps foes guessing', stars: 2, voice: 'shoggoth', color: '#6fd0c0',
    specials: [['Tekeli-li Rush', 'A rolling blob charge.'], ['Eye Bloom', 'Sprouts clay eyes that absorb one hit.'], ['Protoplasm Spike', 'A pseudopod spike. Hits foes out of the air.']],
    madness: ['Tekeli-li!', 90], horror: 'At the Mountains of Madness' },
  migo: { style: 'Darts through the air with strange gadgets', stars: 4, voice: 'mi-go', color: '#f0a0a0',
    specials: [['Brain Cylinder', 'A lobbed canister that bounces twice.'], ['Wing-Glide', 'In the air: a diagonal diving strike.'], ['Spore Cloud', 'A lingering cloud that slows.']],
    madness: ['Whispers in Darkness', 270], horror: 'The Journey to Yuggoth' },
  elderthing: { style: 'Patient and defensive: wings push foes back', stars: 3, voice: 'elder-thing', color: '#b9a0f0',
    specials: [['Star-Head Flare', 'A five-pointed burst projectile.'], ['Fan Gust', 'A wind push: no damage, big pushback.'], ['Shoggoth Whistle', 'A mini shoggoth slides in from behind for one hit.']],
    madness: ['The Nameless City', 90], horror: 'Frozen Aeons' },
  nyarlathotep: { style: 'A trickster: vanishes and turns blows back', stars: 5, voice: 'nyarlathotep', color: '#e8c050',
    specials: [["Black Pharaoh's Step", 'Teleport: Light behind, Medium in front, Heavy above.'], ['Thousand Masks', 'A parry stance that answers with a mask strike.'], ['Shining Trapezohedron', 'A projectile that inverts the colours.']],
    madness: ['The Crawling Chaos', 90], horror: 'The Haunter of the Dark' },
  king: { style: 'Strikes from afar with whips of tattered cloth', stars: 3, voice: 'king-in-yellow', color: '#f0d060',
    specials: [['Tattered Mantle', 'A long cloth lash.'], ['The Yellow Sign', 'A glowing sigil trap on the floor.'], ['Mist of Hali', 'A mist that slows the foe.']],
    madness: ['Have You Seen the Yellow Sign?', 180], horror: 'Carcosa' },
  yogsothoth: { style: 'Floats out of reach and toys with time', stars: 5, voice: 'yog-sothoth', color: '#f0b8d8',
    specials: [['All-in-One', 'Iridescent spheres orbit, then fire.'], ['The Gate', 'Steps into one portal and out of another.'], ['The Key', 'On hit, rewinds the foe\'s position by one second.']],
    madness: ['Beyond the Gate', 90], horror: 'Through the Gate' },
};

export function godInfo(id) {
  const t = TEXT.gods[id] || {};
  const m = META[id] || {};
  return {
    id, name: t.name || id, epithet: t.epithet || '', stage: t.stage || 'rlyeh', rival: t.rival, boss: t.boss,
    style: m.style || '', stars: m.stars || 3, color: m.color || '#efe3c8', voice: m.voice,
    strikers: STRIKERS[id] || ['', '', '', ''], specials: m.specials || [], madness: m.madness || ['Madness', 90], horror: m.horror || 'Horror',
    unlock: t.unlock || null, quotes: t.victoryQuotes || [], text: t,
  };
}

export const portraitUrl = (id) => `assets/ui/portrait-${id}.png`;
export const previewBase = (id) => `assets/sprites/${id}/${id}`;

// A move's name and one line, for the Move List (from the sim move entry).
const BTN = { L: 'Light', M: 'Medium', H: 'Heavy', E: 'Eldritch' };
const BI = { L: 0, M: 1, H: 2, E: 3 };
export function moveWords(god, m) {
  const g = godInfo(god);
  const inp = m.input || {};
  if (m.kind === 'normal') {
    const st = inp.stance === 'air' ? 'Jumping' : inp.stance === 'crouch' ? 'Crouching' : 'Standing';
    let d = g.strikers[BI[inp.btn]] || '';
    if (m.guard && m.guard !== 'overhead') d = d.replace(/,?\s*overhead\b/i, '');
    const tags = [];
    if (m.guard === 'low') tags.push(m.knockdown || inp.btn === 'H' ? 'low sweep' : 'low');
    if (m.guard === 'overhead' && !/overhead/.test(d)) tags.push('overhead');
    if (m.knockdown) tags.push('knockdown');
    if (m.launch && !m.knockdown) tags.push('throws the foe into the air');
    if (tags.length) d += ` (${[...new Set(tags)].join(', ')})`;
    return { name: `${st} ${BTN[inp.btn]}`, desc: d.charAt(0).toUpperCase() + d.slice(1) };
  }
  if (m.kind === 'throw') return { name: 'Throw', desc: 'Light + Medium up close. Hold back to throw backwards.' };
  if (m.kind === 'special') {
    const i = /special(\d)/.exec(m.clip || '')?.[1];
    const sp = g.specials[(i | 0) - 1];
    return sp ? { name: sp[0], desc: sp[1] } : { name: 'Special', desc: '' };
  }
  if (m.kind === 'madness') return { name: g.madness[0], desc: `Madness (50 Dread): turns the foe's directions ${g.madness[1]}°${god === 'nyarlathotep' ? ', turning again every 3 s' : god === 'yogsothoth' ? ', then 180° and 270°' : ''}.` };
  if (m.kind === 'horror') return { name: g.horror, desc: 'Horror (100 Dread): a devastating blow, or a finishing sequence if it ends the round.' };
  return { name: m.id, desc: '' };
}
export { BTN as BTN_NAMES };
