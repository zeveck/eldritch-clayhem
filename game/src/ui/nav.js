// ui/nav.js: menu input from every device, separate from the fight input
// (input.js). Each update turns keys, controllers and the mouse into menu
// events: up / down / left / right / confirm / back / tabL / tabR / throw /
// snap / any, each tagged with the device it came from, so the select screen
// can give each player their own cursor. Directions repeat on a held stick
// or d-pad (350 ms, then every 120 ms). The press that wakes a controller
// presses nothing. Menus ignore Madness rotation (they never see it).

import { padFamily } from '../pad.js';

const PRESETS = ['solo', 'left', 'laptop', 'numpad'];
const DIRS = ['up', 'down', 'left', 'right'];
const ACTS = ['light', 'medium', 'heavy', 'eldritch', 'throw', 'madness', 'snap', 'dash'];

export function createNav({ input, canvas, padSource, clock = () => performance.now() }) {
  const queue = [];
  const held = new Set();
  let last = { kind: 'kb', fam: 'xbox', index: -1 };
  const prev = {};       // pad index → bool[] (buttons down last update)
  const rep = {};        // pad index → { dir, t }
  const seen = new Set(); // pad indexes seen
  let events = [], tick = 0, time = 0, escapeOnly = false;
  let disconnects = [];
  let connects = [];
  const mouse = { x: -1, y: -1, moved: false, down: false, clicked: null, pressAt: null, wheel: 0 };
  let mouseMoveQ = false, clickQ = null, wheelQ = 0;

  const formOpen = () => !!window.gameReport?.isOpen?.();

  // Which presets bind this key to which menu action.
  function keyTags(code) {
    const out = [];
    for (const p of PRESETS) {
      const c = input.controls[p];
      for (const a of DIRS) if (c.keys(a).includes(code)) out.push([a, p]);
      if (c.keys('light').includes(code)) out.push(['confirm', p]);
      if (c.keys('medium').includes(code)) out.push(['back', p]);
      if (c.keys('throw').includes(code)) out.push(['throw', p]);
      if (c.keys('snap').includes(code)) out.push(['snap', p]);
    }
    return out;
  }

  addEventListener('keydown', (e) => {
    if (formOpen() || e.ctrlKey || e.metaKey || e.altKey) return;
    last = { kind: 'kb', fam: last.fam, index: -1 };
    const code = e.code;
    if (/^Arrow|^Space$|^Tab$/.test(code)) e.preventDefault();
    if (!e.repeat || !held.has(code)) since.set(code, tick);
    held.add(code);
    queue.push({ code, repeat: e.repeat });
  }, { passive: false });
  addEventListener('keyup', (e) => { held.delete(e.code); });
  addEventListener('blur', () => held.clear());

  // The keys and buttons of the fight, Enter included. (Not Start, Escape or the letters of a code.)
  const dirKey = (code) => PRESETS.some((p) => DIRS.some((a) => input.controls[p].keys(a).includes(code)));
  const actKey = (code) => /^(Enter|NumpadEnter|Space)$/.test(code) || PRESETS.some((p) => ACTS.some((a) => input.controls[p].keys(a).includes(code)));
  const since = new Map(); // what is down → the update it went down on: a key's code, or 'pad:button'
  // Something down for longer than this is at rest (a stick off its centre, a stuck key): not a press to wait for.
  const REST = 90;
  const fresh = (k) => tick - (since.get(k) ?? tick) < REST;
  const down = () => [
    ...[...held].filter((c) => dirKey(c) || actKey(c)).map((c) => ({ code: c, dir: dirKey(c), fresh: fresh(c) })),
    ...Object.entries(prev).flatMap(([i, p]) => p.map((d, b) => (d && b < 8 ? { pad: +i, button: b, fresh: fresh(`${i}:${b}`) } : null)).filter(Boolean)),
    ...Object.entries(rep).filter(([, r]) => r.dir).map(([i, r]) => ({ pad: +i, dir: true, fresh: r.t < REST })),
  ];
  const tapped = () => events.filter((e) => e.a === 'any' && (e.code ? dirKey(e.code) || actKey(e.code) : e.button < 8 || (e.button >= 12 && e.button < 16)));

  function toLogical(e) {
    const r = canvas.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * 1280, ((e.clientY - r.top) / r.height) * 720];
  }
  addEventListener('pointermove', (e) => { if (formOpen()) return; [mouse.x, mouse.y] = toLogical(e); mouseMoveQ = true; });
  addEventListener('pointerdown', (e) => {
    if (formOpen() || e.target.closest?.('gh-feedback')) return;
    [mouse.x, mouse.y] = toLogical(e); mouse.down = true; mouse.pressAt = [mouse.x, mouse.y]; mouseMoveQ = true;
  });
  addEventListener('pointerup', (e) => {
    if (formOpen()) return;
    [mouse.x, mouse.y] = toLogical(e);
    if (mouse.down) clickQ = { x: mouse.x, y: mouse.y, from: mouse.pressAt };
    mouse.down = false;
  });
  addEventListener('wheel', (e) => { if (!formOpen()) wheelQ += Math.sign(e.deltaY); }, { passive: true });

  function readPads() {
    let pads = [];
    try { pads = ((window.__game?.padSource) || padSource)() || []; } catch { pads = []; }
    return pads.filter((p) => p && p.connected);
  }

  return {
    get events() { return events; },
    get mouse() { return mouse; },
    get last() { return last; },
    get tick() { return tick; },
    get time() { return time; }, // of this update, ms
    // Online, Medium isn't Back: only Escape and a controller's Back button are (main.js).
    set escapeOnly(on) { escapeOnly = on; },
    disconnects: () => disconnects,
    connects: () => connects,
    padIndexes: () => [...seen],
    // One controller family for every prompt: the pad used (or plugged in)
    // last, Xbox names until a pad has been seen; a given pad's own family.
    fam: () => last.fam,
    padFam(i) { const p = readPads().find((x) => x.index === i); return p ? padFamily(p.id) : last.fam; },
    padIds: () => readPads().map((p) => ({ index: p.index, id: p.id, standard: p.mapping === 'standard' })),
    keyHeld: (code) => held.has(code),
    // Is a menu action held on a device ('kb:<preset>' or 'pad:<i>')?
    holding(dev, action) {
      if (dev.startsWith('kb:')) {
        const c = input.controls[dev.slice(3)];
        return c.keys(action).some((k) => held.has(k));
      }
      if (dev.startsWith('pad:')) {
        const i = +dev.slice(4);
        const b = input.controls.pad.pad(action);
        return b.some((x) => prev[i]?.[x]);
      }
      return false;
    },
    // Is anything of the fight down on any device, or was it tapped this frame? (ui/guard.js)
    // A direction that hasn't changed for a second and a half is a stick at rest.
    busy: () => down().some((d) => !d.dir || d.fresh) || tapped().length > 0,
    // ui/hold.js: is this key or button down; and is anything else pressed (dirs: directions too), or an attack held?
    isDown: (s) => (s.code ? held.has(s.code) : !!prev[s.pad]?.[s.button]),
    others: (s, dirs = true) => { const me = (x) => (s.code ? x.code === s.code : x.pad === s.pad && x.button === s.button); return down().some((d) => !d.dir && d.fresh && !me(d)) || tapped().some((e) => !me(e) && (dirs || !(e.code ? dirKey(e.code) : e.button >= 12))); },
    padButtonHeld: (i, b) => !!prev[i]?.[b],
    padAxes: (i) => { const p = readPads().find((x) => x.index === i); return p ? [p.axes[0] || 0, p.axes[1] || 0] : [0, 0]; },
    anyPadHeld: (b) => Object.values(prev).some((p) => p?.[b]),
    update() {
      tick++; time = clock();
      events = []; disconnects = []; connects = [];
      // keys
      while (queue.length) {
        const { code, repeat } = queue.shift();
        const tags = keyTags(code);
        const kb = new Set();
        const acts = new Map();
        for (const [a, p] of tags) { if (!acts.has(a)) acts.set(a, new Set()); acts.get(a).add(p); kb.add(p); }
        if (escapeOnly) acts.delete('back');
        if (code === 'Enter' || code === 'NumpadEnter') acts.set('confirm', new Set(['*']));
        if (code === 'Escape') acts.set('back', new Set(['*']));
        if (code === 'KeyQ') acts.set('tabL', new Set(['*']));
        if (code === 'KeyE') acts.set('tabR', new Set(['*']));
        if (code === 'Space' && !acts.has('confirm')) acts.set('space', new Set(['*']));
        if (!repeat) events.push({ a: 'any', kb: new Set(['*']), code });
        for (const [a, set] of acts) {
          if (repeat && !DIRS.includes(a)) continue;
          events.push({ a, kb: set, code, esc: code === 'Escape' });
        }
      }
      // pads
      const pads = readPads();
      const now = new Set(pads.map((p) => p.index));
      for (const i of seen) if (!now.has(i)) { if (last.index === i) last = { kind: 'kb', fam: last.fam, index: -1 }; /* its buttons are no use in a prompt now */ disconnects.push(i); seen.delete(i); delete prev[i]; delete rep[i]; }
      for (const p of pads) {
        const btn = p.buttons.map((b) => (typeof b === 'object' ? b.pressed || b.value > 0.5 : b > 0.5));
        const first = !seen.has(p.index);
        if (first) { seen.add(p.index); connects.push(p.index); prev[p.index] = btn.slice(); last = { kind: 'pad', fam: padFamily(p.id), index: p.index }; continue; }
        const pv = prev[p.index] || [];
        const fam = padFamily(p.id);
        const ev = (a, extra = {}) => events.push({ a, pad: p.index, fam, ...extra });
        let any = false;
        btn.forEach((d, i) => {
          if (d && !pv[i]) {
            since.set(`${p.index}:${i}`, tick);
            any = true;
            // "Report a bug" reads the standard controllers itself; on another, ○ / B closes it here.
            if (formOpen()) { if (i === 1 && p.mapping !== 'standard') window.gameReport?.close?.(); return; }
            ev('any', { button: i });
            if (i === 0) ev('confirm');
            if (i === 1) ev('back');
            if (i === 9) ev('start');
            if (i === 4) ev('tabL');
            if (i === 5) ev('tabR');
            const act = input.controls.pad.padAction(i);
            if (act === 'throw') ev('throw');
            if (act === 'snap') ev('snap');
          }
        });
        // direction with repeat
        const ax = p.axes[0] || 0, ay = p.axes[1] || 0;
        let dir = null;
        if (btn[12]) dir = 'up'; else if (btn[13]) dir = 'down'; else if (btn[14]) dir = 'left'; else if (btn[15]) dir = 'right';
        else if (Math.hypot(ax, ay) > 0.5) dir = Math.abs(ax) > Math.abs(ay) ? (ax > 0 ? 'right' : 'left') : (ay > 0 ? 'down' : 'up');
        const r = rep[p.index] || (rep[p.index] = { dir: null, t: 0 });
        if (dir && !formOpen()) {
          if (dir !== r.dir) { r.dir = dir; r.t = 0; ev(dir); any = true; }
          else { r.t++; if (r.t >= 21 && (r.t - 21) % 7 === 0) ev(dir); }
        } else { r.dir = null; r.t = 0; }
        if (any) last = { kind: 'pad', fam, index: p.index };
        prev[p.index] = btn;
      }
      // mouse
      mouse.moved = mouseMoveQ; mouseMoveQ = false;
      mouse.clicked = clickQ; clickQ = null;
      mouse.wheel = wheelQ; wheelQ = 0;
      if (mouse.moved || mouse.clicked) { /* the mouse doesn't change the prompt family */ }
    },
    // Does an event belong to a device ('kb:<preset>' | 'pad:<i>' | 'any')?
    from(e, dev) {
      if (dev === 'any' || !dev) return true;
      if (dev.startsWith('kb:')) return !!e.kb && (e.kb.has(dev.slice(3)) || e.kb.has('*'));
      if (dev.startsWith('pad:')) return e.pad === +dev.slice(4);
      return false;
    },
    // Prompt glyphs for the device used last.
    glyph(action) {
      if (last.kind === 'pad') return { pad: { confirm: 0, back: 1, tabL: 4, tabR: 5, start: 9, reset: 8, left: 14, right: 15 }[action] ?? 0, fam: last.fam };
      return { key: { confirm: 'Enter', back: 'Escape', tabL: 'KeyQ', tabR: 'KeyE', start: 'Escape', reset: 'Backspace', left: 'ArrowLeft', right: 'ArrowRight' }[action] || 'Enter' };
    },
    clearHeld() { held.clear(); },
  };
}
