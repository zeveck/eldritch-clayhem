// input.js: keyboard and pads → one screen-space bitmask per player per sim
// frame (up, down, left, right, L, M, H, E, Throw, Madness, Snap Out, Dash).
// Keys are read by event.code through the gameControls bindings, one binding
// set per preset: P1 Solo (U I J K / O L / Space, WASD + arrows), P1 Left half
// (R T F G / Y H / C), P2 Laptop (; ' . / [ ] ,) and P2 Numpad (7 8 4 5 9 6 0).
// A press shorter than a frame still counts (held ∪ pressed-since-last-read).
// Madness rotation is NOT applied here: the sim does it.

import { B } from '../rules/consts.js';
import { readPads, padFamily } from './pad.js';

const BIT = {
  up: B.UP, down: B.DOWN, left: B.LEFT, right: B.RIGHT, light: B.L, medium: B.M, heavy: B.H, eldritch: B.E,
  throw: B.THROW, madness: B.MAD, snap: B.SNAP, dash: B.DASH,
};
const NAMES = {
  up: 'Up', down: 'Down', left: 'Left', right: 'Right', light: 'Light', medium: 'Medium', heavy: 'Heavy', eldritch: 'Eldritch',
  throw: 'Throw', madness: 'Madness', snap: 'Snap Out', dash: 'Dash',
};
const WASD = { up: ['KeyW'], down: ['KeyS'], left: ['KeyA'], right: ['KeyD'] };
const ARROWS = { up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'] };
const btns = (l, m, h, e, t, mad, snap) => ({ light: [l], medium: [m], heavy: [h], eldritch: [e], throw: [t], madness: [mad], snap: [snap], dash: [] });

export const PRESETS = {
  solo: { name: 'P1 Solo', keys: { up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], ...btns('KeyU', 'KeyI', 'KeyJ', 'KeyK', 'KeyO', 'KeyL', 'Space') } },
  left: { name: 'P1 Left half', keys: { ...WASD, ...btns('KeyR', 'KeyT', 'KeyF', 'KeyG', 'KeyY', 'KeyH', 'KeyC') } },
  laptop: { name: 'P2 Laptop', keys: { ...ARROWS, ...btns('Semicolon', 'Quote', 'Period', 'Slash', 'BracketLeft', 'BracketRight', 'Comma') } },
  numpad: { name: 'P2 Numpad', keys: { ...ARROWS, ...btns('Numpad7', 'Numpad8', 'Numpad4', 'Numpad5', 'Numpad9', 'Numpad6', 'Numpad0') } },
};
const PAD = { up: [12], down: [13], left: [14], right: [15], light: [2], medium: [3], heavy: [0], eldritch: [1], throw: [5], madness: [7], snap: [4], dash: [6] };

// One gameControls instance per keyboard preset, plus one for pads.
function setupControls() {
  const gc = window.gameControls;
  const fixed = (keys, pad) => ({
    pause: { name: 'Pause', keys, pad: [9], fixed: true },
    reset: { name: 'Training reset', keys: ['Backspace'], pad: [8], fixed: true },
  });
  const out = {};
  for (const [id, p] of Object.entries(PRESETS)) {
    const actions = {};
    for (const a of Object.keys(BIT)) actions[a] = { name: NAMES[a], keys: p.keys[a].slice() };
    Object.assign(actions, fixed(id === 'solo' ? ['Escape', 'KeyP'] : ['Escape']));
    out[id] = gc.setup({ key: `ecl-keys-${id}`, actions });
  }
  const padActions = {};
  for (const a of Object.keys(BIT)) padActions[a] = { name: NAMES[a], keys: [], pad: PAD[a].slice() };
  Object.assign(padActions, fixed([]));
  out.pad = gc.setup({ key: 'ecl-pad', actions: padActions });
  return out;
}

export function createInput({ padSource, onSystem } = {}) {
  const controls = setupControls();
  const held = new Set();
  const tapped = new Set();
  // players[i].device: 'kb:solo' | 'kb:left' | 'kb:laptop' | 'kb:numpad' | 'pad:<index>' | 'cpu'
  const players = [{ device: 'kb:solo' }, { device: 'cpu' }];
  const injected = [[], []]; // { bits, frames } from __game.press
  let last = { kind: 'keyboard', id: '' };
  let pads = [];

  const presetOf = (p) => (players[p].device.startsWith('kb:') ? players[p].device.slice(3) : null);
  const activePresets = () => players.map((_, i) => presetOf(i)).filter(Boolean);

  function bound(code) {
    for (const id of activePresets()) if (controls[id].keyAction(code)) return controls[id].keyAction(code);
    return null;
  }
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; // never a game key (Ctrl+Shift+F is the bug report)
    const action = bound(e.code);
    if (action || /^Arrow|^Space$|^Backspace$/.test(e.code)) e.preventDefault();
    last = { kind: 'keyboard', id: '' };
    if (e.repeat) return;
    held.add(e.code);
    tapped.add(e.code);
    if (action === 'pause' || action === 'reset') onSystem?.(action, Math.max(0, players.findIndex((_, i) => presetOf(i) && controls[presetOf(i)].keyAction(e.code))));
    else if (e.code === 'Escape') onSystem?.('pause', 0);
  }, { passive: false });
  addEventListener('keyup', (e) => { held.delete(e.code); });
  addEventListener('blur', () => held.clear());

  function keyBits(preset) {
    const c = controls[preset];
    let bits = 0;
    for (const [action, bit] of Object.entries(BIT)) {
      for (const k of c.keys(action)) if (held.has(k) || tapped.has(k)) { bits |= bit; break; }
    }
    return bits;
  }

  return {
    controls, players,
    // Poll pads once per sim update (before reading players).
    poll() {
      pads = readPads(padSource, controls.pad);
      for (const p of pads) {
        if (p.any) last = { kind: 'gamepad', id: p.id };
        const owner = Math.max(0, players.findIndex((pl) => pl.device === `pad:${p.index}`));
        for (const a of p.pressed) if (a === 'pause' || a === 'reset') onSystem?.(a, owner);
      }
    },
    // The device bitmask for player 0/1 this frame (screen space, pre-rotation).
    bits(p) {
      const dev = players[p].device;
      let bits = 0;
      if (dev.startsWith('kb:')) bits |= keyBits(dev.slice(3));
      if (dev.startsWith('pad:')) bits |= pads.find((x) => `pad:${x.index}` === dev)?.bits || 0;
      // An unclaimed pad also drives a keyboard P1 (one player with a controller).
      if (p === 0 && dev.startsWith('kb:')) {
        for (const x of pads) if (!players.some((pl) => pl.device === `pad:${x.index}`)) bits |= x.bits;
      }
      const inj = injected[p];
      for (const j of inj) bits |= j.bits;
      return bits;
    },
    // After each sim update: forget taps, count down injected presses.
    endFrame() {
      tapped.clear();
      for (const inj of injected) {
        for (const j of inj) j.frames--;
        for (let i = inj.length - 1; i >= 0; i--) if (inj[i].frames <= 0) inj.splice(i, 1);
      }
    },
    inject(p, bits, frames) { injected[p].push({ bits, frames: Math.max(1, frames | 0) }); },
    // The label of an action's first key for a player ("Space", "C", "Num 0", or a pad name).
    label(p, action) {
      const dev = players[p].device;
      if (dev.startsWith('kb:')) {
        const k = controls[dev.slice(3)].keys(action)[0];
        return k ? controls[dev.slice(3)].label(k) : '';
      }
      if (dev.startsWith('pad:')) {
        const fam = padFamily(pads.find((x) => `pad:${x.index}` === dev)?.id);
        const b = controls.pad.pad(action)[0];
        return padName(fam, b);
      }
      return '';
    },
    setDevice(p, device) { players[p].device = device; },
    last: () => last,
    pads: () => pads,
    held: () => [...held],
  };
}

export function padName(fam, b) {
  const ps = { 0: '✕', 1: '○', 2: '□', 3: '△', 4: 'L1', 5: 'R1', 6: 'L2', 7: 'R2', 8: 'Create', 9: 'Options' };
  const xb = { 0: 'A', 1: 'B', 2: 'X', 3: 'Y', 4: 'LB', 5: 'RB', 6: 'LT', 7: 'RT', 8: 'View', 9: 'Menu' };
  const nin = { 0: 'B', 1: 'A', 2: 'Y', 3: 'X', 4: 'L', 5: 'R', 6: 'ZL', 7: 'ZR', 8: '−', 9: '+' };
  return (fam === 'ps' ? ps : fam === 'nintendo' ? nin : xb)[b] ?? `B${b}`;
}
