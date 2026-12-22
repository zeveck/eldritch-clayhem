// pad.js: gamepads, read fresh every update through __game.padSource
// (default navigator.getGamepads, so tests can inject two fake pads).
// Standard mapping; left stick (dead zone 0.25, by length) and d-pad move.
// Returns, per pad index, the screen-space bitmask plus fixed-button edges.

import { B } from '../rules/consts.js';

const DEAD = 0.25;
const prevButtons = {};

export function defaultPadSource() {
  try { return navigator.getGamepads ? Array.from(navigator.getGamepads()) : []; } catch { return []; }
}

// The pad bindings (gameControls instance) map button index → action.
const BIT = {
  up: B.UP, down: B.DOWN, left: B.LEFT, right: B.RIGHT, light: B.L, medium: B.M, heavy: B.H, eldritch: B.E,
  throw: B.THROW, madness: B.MAD, snap: B.SNAP, dash: B.DASH,
};

// Read every connected pad: [{ index, id, bits, pressed: Set(actions just pressed), any }]
export function readPads(source, controls) {
  const out = [];
  let pads = [];
  try { pads = (source || defaultPadSource)() || []; } catch { pads = []; }
  for (const p of pads) {
    if (!p || !p.connected) continue;
    let bits = 0;
    const pressed = new Set();
    const prev = prevButtons[p.index] || [];
    const now = [];
    let any = false;
    p.buttons.forEach((b, i) => {
      const down = typeof b === 'object' ? (b.pressed || b.value > 0.5) : b > 0.5;
      now[i] = down;
      if (!down) return;
      any = true;
      const action = controls?.padAction(i);
      if (action && BIT[action]) bits |= BIT[action];
      if (!prev[i] && action) pressed.add(action);
    });
    prevButtons[p.index] = now;
    const ax = p.axes[0] || 0, ay = p.axes[1] || 0;
    if (Math.hypot(ax, ay) > DEAD) {
      if (ax > 0.38) bits |= B.RIGHT; else if (ax < -0.38) bits |= B.LEFT;
      if (ay > 0.38) bits |= B.DOWN; else if (ay < -0.38) bits |= B.UP;
      any = true;
    }
    out.push({ index: p.index, id: p.id || 'Gamepad', bits, pressed, any, mapping: p.mapping });
  }
  return out;
}

// Controller family for button names (gamepad.md).
export function padFamily(id = '') {
  if (/045e|xbox|xinput/i.test(id)) return 'xbox';
  if (/054c|dualsense|dualshock|playstation|wireless controller/i.test(id)) return 'ps';
  if (/057e|pro controller|joy-con/i.test(id)) return 'nintendo';
  return 'xbox';
}
