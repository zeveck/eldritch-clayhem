// ui/glyphs.js: what to draw for a player's bound action: a key cap
// ({ key: code }) or a controller button ({ pad, fam }), read from the
// current bindings, for whichever device that player used last.

// The device player p's prompts show. `input.players` holds who is on what; a
// controller nobody has claimed also drives a keyboard Player 1 (input.js), who
// then sees its buttons while it's the device used last.
export function promptDevice(input, nav, p) {
  let dev = input.players[p]?.device || 'kb:solo';
  if (dev === 'cpu') dev = input.players[0].device === 'cpu' ? 'kb:solo' : input.players[0].device;
  if ((p === 0 || dev === input.players[0].device) && dev.startsWith('kb:') && nav.last.kind === 'pad' && !input.players.some((pl) => pl.device === `pad:${nav.last.index}`)) return `pad:${nav.last.index}`;
  return dev;
}

export function bindGlyph(input, nav, dev, action) {
  if (dev.startsWith('pad:')) {
    const b = input.controls.pad.pad(action)[0];
    return { pad: b ?? 0, fam: nav.padFam(+dev.slice(4)) };
  }
  const preset = dev.startsWith('kb:') ? dev.slice(3) : 'solo';
  const k = input.controls[preset].keys(action)[0];
  return { key: k || 'Space' };
}

// Glyph for a player's action, for prompts.
export const glyphFor = (input, nav, p, action) => bindGlyph(input, nav, promptDevice(input, nav, p), action);
// The same for a player's own HUD prompts: none for the CPU or the Training dummy.
export const hudGlyph = (input, nav, p, action) => (input.players[p].device === 'cpu' ? null : glyphFor(input, nav, p, action));

// The device the person is using now, for guidance outside a fight (How to
// Play, the Gallery): the controller used last, or Player 1's own keyboard keys.
export function guideDevice(input, nav) {
  if (nav.last.kind === 'pad') return `pad:${nav.last.index}`;
  const dev = input.players[0].device;
  return dev.startsWith('kb:') ? dev : 'kb:solo';
}

export function deviceName(dev, nav) {
  if (!dev) return '';
  if (dev === 'cpu') return 'CPU';
  if (dev.startsWith('pad:')) return `Controller ${+dev.slice(4) + 1}`;
  return { 'kb:solo': 'Keyboard', 'kb:left': 'Keyboard: Left half', 'kb:laptop': 'Keyboard: Laptop keys', 'kb:numpad': 'Keyboard: Numpad' }[dev] || dev;
}
