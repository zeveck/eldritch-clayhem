// fight/roster.js: the gods the sim knows, and their move files compiled
// once into lookup tables (px → 1/256 px, cancel defaults, input tables).
// Compiled sets are never put in state: state names a god by id.
// To add a god: import its move file and add it to FILES.

import capsule from './moves/capsule.js';
import cthulhu from './moves/cthulhu.js';
import shoggoth from './moves/shoggoth.js';
import yogsothoth from './moves/yogsothoth.js';
import elderthing from './moves/elderthing.js';
import dagon from './moves/dagon.js';
import migo from './moves/migo.js';
import king from './moves/king.js';
import shub from './moves/shub.js';
import nyarlathotep from './moves/nyarlathotep.js';
import { FP } from './consts.js';

const FILES = { capsule, cthulhu, shoggoth, yogsothoth, elderthing, dagon, migo, king, shub, nyarlathotep };
const RANK = { L: 1, M: 2, H: 3, E: 4, S: 5, T: 0 };
const fp = (px) => Math.round(px * FP);
const cache = {};

export const gods = () => Object.keys(FILES);

// Register a god's move file at run time (later gods, tests).
export function register(file) { FILES[file.id] = file; delete cache[file.id]; }

export function getSet(god) {
  if (cache[god]) return cache[god];
  const src = FILES[god];
  if (!src) throw new Error(`unknown god: ${god}`);
  const set = {
    id: src.id, name: src.name, hp: src.hp || 1000, src,
    clips: src.clips,
    boxes: src.boxes,
    boxOverrides: src.boxOverrides || {},
    walkF: fp(src.walk.fwd), walkB: fp(src.walk.back), stride: src.walk.stride,
    dash: { frames: src.dash.frames, dist: fp(src.dash.dist), inv: src.dash.inv || null },
    backdash: { frames: src.backdash.frames, dist: fp(src.backdash.dist), inv: src.backdash.inv || null },
    jump: { squat: src.jump.squat, vy: fp(src.jump.vy), vxF: fp(src.jump.vxFwd), vxB: fp(src.jump.vxBack), hover: src.jump.hover || 0 },
    pushbox: src.pushbox, asymPush: !!src.asymPush,
    throwReach: src.throwReach ?? 30,
    madness: { angles: src.madness.angles.slice(), every: src.madness.every || 0 },
    ents: {},
    moves: {},
    normals: { stand: {}, crouch: {}, air: {} },
    specials: [],   // { motion, btn, id, air }
    ai: src.ai || {},
    airDash: src.airDash ? { frames: src.airDash.frames, dist: fp(src.airDash.dist), attackAfter: src.airDash.attackAfter ?? 6 } : null,
  };
  for (const [name, e] of Object.entries(src.ents || {})) {
    set.ents[name] = { ...e, box: e.box || src.boxes.ents?.[name], push: fp(e.push || 0), life: e.life || 120, hits: e.hits || 1 };
    if (e.gravity) set.ents[name].gravity = fp(e.gravity);
    if (e.launch) set.ents[name].launch = { vx: fp(e.launch.vx), vy: fp(e.launch.vy) };
  }
  for (const [id, m] of Object.entries(src.moves)) {
    const mv = { ...m, id };
    mv.total = m.startup + m.active + m.recovery;
    mv.rank = RANK[m.strength] ?? 0;
    mv.push = fp(m.push || 0);
    if (m.launch) mv.launch = { vx: fp(m.launch.vx), vy: fp(m.launch.vy) };
    if (m.motion) mv.motion = m.motion.map((k) => ({ at: k.at, vx: fp(k.vx || 0), vy: k.vy ? fp(k.vy) : 0 }));
    // spawn: one entity, or a list (All-in-One's orb volley) fired on their own frames.
    const sp = (k) => ({ ...k, x: fp(k.x), y: fp(k.y), vx: fp(k.vx || 0), vy: fp(k.vy || 0), atFoe: k.atFoe ? k.atFoe.map(fp) : null });
    if (m.spawn) mv.spawn = Array.isArray(m.spawn) ? m.spawn.map(sp) : sp(m.spawn);
    if (m.wind) mv.wind = { box: m.wind.box, push: fp(m.wind.push) };
    if (m.teleport) mv.teleport = { ...m.teleport, behind: fp(m.teleport.behind), front: fp(m.teleport.front), above: fp(m.teleport.above || 0) };
    if (m.grab) mv.grab = { ...m.grab, reach: fp(m.grab.reach ?? src.throwReach ?? 30), throwVx: fp(m.grab.throwVx || 4) };
    const defaults = m.kind === 'normal'
      ? { chain: true, special: true, horror: true, madness: mv.rank >= 2 }
      : m.kind === 'special' ? { horror: true } : {};
    mv.cancel = { chain: false, special: false, madness: false, horror: false, ...defaults, ...(m.cancel || {}) };
    if (m.input.stance === 'air') mv.cancel.chain = false;
    set.moves[id] = mv;
    const inp = m.input;
    if (inp.btn && !inp.motion) set.normals[inp.stance][inp.btn] = id;
    else if (inp.motion) set.specials.push({ motion: inp.motion, btn: inp.btn, id, air: inp.stance === 'air' });
  }
  cache[god] = set;
  return set;
}
