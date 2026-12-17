// ui/glyphs.js: what to draw for a player's bound action: a key cap
// ({ key: code }) or a controller button ({ pad, fam }), read from the
// current bindings, for whichever device that player used last.

export function promptDevice(input, nav, p) {
  let dev = input.players[p]?.device || 'kb:solo';
  if (dev === 'cpu') dev = input.players[0].device === 'cpu' ? 'kb:solo' : input.players[0].device;
  // A keyboard player who last touched an unclaimed controller sees its buttons.
  if (dev.startsWith('kb:') && nav.last.kind === 'pad' && !input.players.some((pl) => pl.device === `pad:${nav.last.index}`)) return `pad:${nav.last.index}`;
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

export function deviceName(dev, nav) {
  if (!dev) return '';
  if (dev === 'cpu') return 'CPU';
  if (dev.startsWith('pad:')) return `Controller ${+dev.slice(4) + 1}`;
  return { 'kb:solo': 'Keyboard', 'kb:left': 'Keyboard: Left half', 'kb:laptop': 'Keyboard: Laptop keys', 'kb:numpad': 'Keyboard: Numpad' }[dev] || dev;
}
