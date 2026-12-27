// screens/options.js: the Controls screen (per keyboard preset and for
// controllers: every action rebindable, Pause and Training reset fixed,
// swaps explained, reset asks first), Settings, and the Devices panel
// (who is which device, swap, P2's Laptop / Numpad keys, a key test strip).

import { PAL, FONT, TITLE, backdrop, clay, text, para, prompts, keycap, padGlyph, keyName, shade, rr, arrow, FOOT } from '../ui/kit.js';
import { createMenu } from '../ui/menu.js';
import { PRESETS, padName } from '../input.js';
import { deviceName } from '../ui/glyphs.js';
import { padFamily } from '../pad.js';

const ACTIONS = ['up', 'down', 'left', 'right', 'light', 'medium', 'heavy', 'eldritch', 'throw', 'madness', 'snap', 'dash', 'pause', 'reset'];
const TABS = [['solo', 'P1 Solo'], ['left', 'P1 Left half'], ['laptop', 'P2 Laptop'], ['numpad', 'P2 Numpad'], ['pad', 'Controllers']];
const PARTNERS = { left: ['laptop', 'numpad'], laptop: ['left'], numpad: ['left'], solo: [] };
const MODS = /^(Shift|Control|Alt|Meta|OS)(Left|Right)$|^CapsLock$|^Tab$|^ContextMenu$/;

export function controlsScreen(app, o = {}) {
  const { ctx, nav, audio, input } = app;
  let t = 0, tab = o.tab ?? 0, row = 0, col = 0;
  let listen = null;   // { action, slot, armed, padDown: { i, b, t } }
  let msg = '', msgT = 0, confirmReset = false;
  const ctl = () => input.controls[TABS[tab][0]];
  const isPad = () => TABS[tab][0] === 'pad';
  const ROW0 = 146, RH = 29.5;
  const footerRow = ACTIONS.length; // reset / devices / back
  const footer = [['reset', 'Reset to defaults'], ['devices', 'Devices and key test'], ['back', 'Back']];
  const cols = () => (row === footerRow ? footer.length : isPad() ? 1 : 2);
  const say = (m) => { msg = m; msgT = 260; };
  const name = (a) => ctl().actions().find((x) => x.id === a)?.name || a;

  function startListen() {
    const a = ACTIONS[row];
    const def = ctl().actions().find((x) => x.id === a);
    if (def?.fixed) { say(`${def.name} is fixed, so the menus can always be reached.`); audio.play('menu-back'); return; }
    listen = { action: a, slot: isPad() ? 0 : col, armed: false, wait: input.held().slice(), padDown: null };
    audio.play('menu-confirm');
  }
  function bindKey(code) {
    const c = ctl(), preset = TABS[tab][0];
    if (MODS.test(code)) { say('Ctrl, Shift, Alt and Meta can\'t be game keys. Pick another.'); return false; }
    if (code === 'KeyM') { say('M mutes the sound everywhere, so it can\'t be a game key. Pick another.'); return false; }
    if (/^F\d+$/.test(code)) { say(`${code} belongs to the browser and the game's shortcuts. Pick another.`); return false; }
    for (const p of PARTNERS[preset]) if (input.controls[p].keyAction(code) && !['pause', 'reset'].includes(input.controls[p].keyAction(code))) {
      say(`${keyName(code)} is ${PRESETS[p].name}'s ${input.controls[p].actions().find((x) => x.id === input.controls[p].keyAction(code)).name}: both play at once. Pick another.`); return false;
    }
    const old = c.keys(listen.action)[listen.slot];
    const r = c.bindKey(listen.action, listen.slot, code);
    if (r === false) { say(`${keyName(code)} can't be used here.`); return false; }
    say(r ? `${keyName(code)} was ${name(r)}'s: swapped, so ${name(r)} is on ${old ? keyName(old) : 'its other key'}.` : `${name(listen.action)}: ${keyName(code)}.`);
    return true;
  }
  function bindPad(b) {
    const c = ctl();
    const old = c.pad(listen.action)[0];
    const r = c.bindPad(listen.action, 0, b);
    if (r === false) { say('That button is fixed.'); return false; }
    say(r ? `That button was ${name(r)}'s: swapped, so ${name(r)} has the old one.` : `${name(listen.action)} bound.`);
    return true;
  }

  function listenUpdate() {
    const L = listen;
    if (window.gameReport?.isOpen?.()) { L.padDown = null; return; } // (its buttons are the report's)
    if (!L.armed) {
      if (!L.wait.some((k) => input.held().includes(k)) && !nav.anyPadHeld(0)) { L.armed = true; nav.update(); }
      return;
    }
    if (isPad()) {
      // bind on release; holding ○/B for a second cancels
      for (const i of nav.padIndexes()) {
        for (let b = 0; b < 16; b++) {
          if (b >= 12 && b <= 15) continue;
          const down = nav.padButtonHeld(i, b);
          if (down && !L.padDown) L.padDown = { i, b, t: 0 };
        }
      }
      if (L.padDown) {
        const d = L.padDown;
        if (nav.padButtonHeld(d.i, d.b)) { d.t++; if (d.b === 1 && d.t >= 60) { listen = null; say('Cancelled.'); audio.play('menu-back'); } }
        else { if (d.b === 8 || d.b === 9) say(`${padName(nav.fam(), 9)} and ${padName(nav.fam(), 8)} stay as Pause and Training reset.`); else if (bindPad(d.b)) audio.play('menu-confirm'); listen = null; }
      }
      for (const e of nav.events) if (e.code === 'Escape') { listen = null; say('Cancelled.'); }
      return;
    }
    for (const e of nav.events) {
      if (e.a !== 'any' || !e.code) continue;
      if (e.code === 'Escape') { listen = null; say('Cancelled.'); audio.play('menu-back'); return; }
      if (bindKey(e.code)) { audio.play('menu-confirm'); listen = null; return; }
    }
    for (const e of nav.events) if (e.pad !== undefined && e.a === 'back') { listen = null; say('Cancelled.'); }
  }

  function cellRect(r, c) {
    if (r === footerRow) return [250 + c * 270, 614, 250, 40];
    if (isPad()) return [700, ROW0 + r * RH, 220, RH - 4];
    return [560 + c * 220, ROW0 + r * RH, 200, RH - 4];
  }

  return {
    name: 'controls',
    get typing() { return !!listen; },
    update() {
      t++; if (msgT) msgT--;
      if (listen) { listenUpdate(); return; }
      if (confirmReset) {
        for (const e of nav.events) {
          if (e.a === 'confirm' || e.a === 'space') { ctl().reset(); say(`${TABS[tab][1]}: back to the defaults.`); confirmReset = false; audio.play('menu-confirm'); }
          else if (e.a === 'back') { confirmReset = false; audio.play('menu-back'); }
        }
        if (nav.mouse.clicked) { const c = nav.mouse.clicked; if (c.x >= 430 && c.x <= 630 && c.y >= 400 && c.y <= 450) { ctl().reset(); say(`${TABS[tab][1]}: back to the defaults.`); audio.play('menu-confirm'); confirmReset = false; } else if (c.x >= 650 && c.x <= 850 && c.y >= 400 && c.y <= 450) confirmReset = false; }
        return;
      }
      const activate = () => {
        if (row === footerRow) {
          const id = footer[col][0];
          if (id === 'reset') { confirmReset = true; audio.play('menu-confirm'); }
          else if (id === 'devices') { audio.play('menu-confirm'); app.push(devicesScreen(app, { back: () => app.pop() })); }
          else { audio.play('menu-back'); o.back ? o.back() : app.pop(); }
        } else startListen();
      };
      for (const e of nav.events) {
        if (e.a === 'up') { row = (row + footerRow) % (footerRow + 1); col = Math.min(col, cols() - 1); audio.play('menu-move'); }
        else if (e.a === 'down') { row = (row + 1) % (footerRow + 1); col = Math.min(col, cols() - 1); audio.play('menu-move'); }
        else if (e.a === 'left') { col = (col + cols() - 1) % cols(); audio.play('menu-move'); }
        else if (e.a === 'right') { col = (col + 1) % cols(); audio.play('menu-move'); }
        else if (e.a === 'tabL') { tab = (tab + TABS.length - 1) % TABS.length; col = 0; audio.play('menu-move'); }
        else if (e.a === 'tabR') { tab = (tab + 1) % TABS.length; col = 0; audio.play('menu-move'); }
        else if (e.a === 'confirm' || e.a === 'space') { activate(); if (listen) return; }
        else if (e.a === 'back') { audio.play('menu-back'); o.back ? o.back() : app.pop(); return; }
      }
      // mouse
      const ms = nav.mouse;
      const hit = (r, c, px, py) => { const [x, y, w, h] = cellRect(r, c); return px >= x && px <= x + w && py >= y && py <= y + h; };
      for (let r = 0; r <= footerRow; r++) {
        const n = r === footerRow ? footer.length : isPad() ? 1 : 2;
        for (let c = 0; c < n; c++) {
          if (ms.moved && hit(r, c, ms.x, ms.y)) { row = r; col = c; }
          if (ms.clicked && hit(r, c, ms.clicked.x, ms.clicked.y)) { row = r; col = c; activate(); }
        }
      }
      if (ms.clicked) TABS.forEach((_, i) => { const x = 90 + i * 222; if (ms.clicked.x >= x && ms.clicked.x <= x + 210 && ms.clicked.y >= 78 && ms.clicked.y <= 122) { tab = i; col = 0; } });
    },
    render() {
      backdrop(ctx, t);
      text(ctx, 'Controls', 640, 58, { font: TITLE(56), color: PAL.yellow, align: 'center', stroke: PAL.abyss, lw: 8 });
      TABS.forEach(([, label], i) => {
        const x = 90 + i * 222, on = i === tab;
        clay(ctx, x, 78, 210, 44, { fill: on ? 'rgba(95,70,150,0.97)' : 'rgba(42,35,80,0.85)', edge: on ? PAL.yellow : 'rgba(14,10,26,0.9)', r: 14, lw: 3 });
        text(ctx, label, x + 105, 108, { font: FONT(20, 600), color: on ? '#fff4d0' : PAL.bone, align: 'center' });
      });
      const tl = nav.glyph('tabL'), tr = nav.glyph('tabR');
      if (tl.key) { keycap(ctx, tl.key, 46, 86, 28); keycap(ctx, tr.key, 1206, 86, 28); } else { padGlyph(ctx, tl.fam, 4, 40, 86, 28); padGlyph(ctx, tr.fam, 5, 1206, 86, 28); }
      text(ctx, 'Action', 330, 136, { font: FONT(16, 600), color: PAL.dim });
      if (isPad()) text(ctx, 'Button', 810, 136, { font: FONT(16, 600), color: PAL.dim, align: 'center' });
      else text(ctx, 'Keys', 570, 136, { font: FONT(16, 600), color: PAL.dim }); // (over the first key column)
      const fam = nav.fam();
      ACTIONS.forEach((a, r) => {
        const def = ctl().actions().find((x) => x.id === a);
        const y = ROW0 + r * RH;
        if (r % 2 === 0) { ctx.fillStyle = 'rgba(42,35,80,0.5)'; rr(ctx, 320, y - 2, 640, RH, 8); ctx.fill(); }
        text(ctx, def?.name || a, 336, y + 20, { font: FONT(19, 600), color: def?.fixed ? PAL.dim : PAL.bone });
        if (def?.fixed) text(ctx, 'fixed', 520, y + 20, { font: FONT(14, 500), color: PAL.grey });
        const n = isPad() ? 1 : 2;
        for (let c = 0; c < n; c++) {
          const [x, yy, w, h] = cellRect(r, c);
          const f = row === r && col === c;
          const lis = listen && listen.action === a && (isPad() || listen.slot === c);
          if (f || lis) { ctx.strokeStyle = PAL.yellow; ctx.lineWidth = 3; rr(ctx, x - 3, yy - 2, w + 6, h + 4, 8); ctx.stroke(); }
          if (lis) { text(ctx, isPad() ? 'Press a button' : 'Press a key', x + w / 2, yy + 20, { font: FONT(17, 700), color: PAL.yellow, align: 'center' }); continue; }
          if (isPad()) {
            const b = def?.pad?.[0];
            if (b !== undefined) padGlyph(ctx, fam, b, x + w / 2 - 14, yy, 26);
          } else {
            const k = def?.keys?.[c];
            if (k) keycap(ctx, k, x + 10, yy, 26, { dim: def.fixed });
            else text(ctx, !def?.fixed && (c === 1 || !def?.keys?.length) ? '+ add' : '', x + 14, yy + 19, { font: FONT(15, 500), color: PAL.grey });
          }
        }
      });
      footer.forEach(([id, label], c) => {
        const [x, y, w, h] = cellRect(footerRow, c);
        const f = row === footerRow && col === c;
        clay(ctx, x, y, w, h, { fill: f ? 'rgba(95,70,150,0.97)' : 'rgba(42,35,80,0.9)', edge: f ? PAL.yellow : 'rgba(14,10,26,0.9)', r: 14, lw: 3 });
        text(ctx, label, x + w / 2, y + 27, { font: FONT(19, 600), align: 'center', color: f ? '#fff4d0' : PAL.bone });
      });
      if (msgT) text(ctx, msg, 640, 594, { font: FONT(18, 600), color: PAL.yellow, align: 'center', maxW: 1100 });
      // notes
      text(ctx, isPad() ? `Hold ${padName(fam, 8)}: report a bug (in Training: record)` : 'Ctrl+Shift+F: report a bug', 1250, 140, { font: FONT(15, 500), color: PAL.dim, align: 'right' });
      if (isPad()) {
        const nonStd = nav.padIds().some((p) => !p.standard);
        para(ctx, nonStd ? 'Controllers work best in Chrome or Edge.' : `One set of buttons for every controller. Hold ${padName(fam, 1)} for a second to cancel.`, 990, 190, 260, { font: FONT(15, 500), color: PAL.dim, lh: 20 });
      } else para(ctx, TABS[tab][0] === 'solo' ? 'Used when you play alone (arrows work too).' : TABS[tab][0] === 'left' ? 'P1 when two people share the keyboard.' : 'P2 on a shared keyboard.', 990, 190, 260, { font: FONT(15, 500), color: PAL.dim, lh: 20 });
      prompts(ctx, listen ? [[{ key: 'Escape' }, 'Cancel']] : [[nav.glyph('confirm'), 'Change'], [[nav.glyph('tabL'), nav.glyph('tabR')], 'Keyboard / controller'], [nav.glyph('back'), 'Back']], 640, FOOT, { h: 24 });
      if (confirmReset) {
        shade(ctx, 0.6);
        clay(ctx, 380, 280, 520, 190, { fill: 'rgba(42,35,80,0.98)', glow: 'rgba(224,192,64,0.4)' });
        text(ctx, `Reset ${TABS[tab][1]} to the defaults?`, 640, 340, { font: FONT(26, 700), align: 'center', maxW: 480 });
        clay(ctx, 430, 400, 200, 50, { fill: 'rgba(95,70,150,0.97)', edge: PAL.yellow, r: 16 }); text(ctx, 'Reset', 530, 433, { font: FONT(22, 700), align: 'center' });
        clay(ctx, 650, 400, 200, 50, { r: 16 }); text(ctx, 'Keep', 750, 433, { font: FONT(22, 700), align: 'center' });
        prompts(ctx, [[nav.glyph('confirm'), 'Reset'], [nav.glyph('back'), 'Keep']], 640, 500, { h: 24 });
      }
    },
    buttons() {
      const out = [];
      TABS.forEach(([, l], i) => out.push({ label: l, x: 90 + i * 222, y: 78, w: 210, h: 44 }));
      ACTIONS.forEach((a, r) => { for (let c = 0; c < (isPad() ? 1 : 2); c++) { const [x, y, w, h] = cellRect(r, c); out.push({ label: `${a} ${c + 1}`, x, y, w, h }); } });
      footer.forEach(([, l], c) => { const [x, y, w, h] = cellRect(footerRow, c); out.push({ label: l, x, y, w, h }); });
      return out;
    },
    sub: () => ({ tab: TABS[tab][0], row, col, listening: listen ? listen.action : null, msg: msgT ? msg : '' }),
  };
}

// ── Settings ──
export function settingsScreen(app, o = {}) {
  const { ctx, nav, audio, save } = app;
  let t = 0;
  const st = save.settings;
  const pct = (v) => `${Math.round(v * 100)}%`;
  const vol = (k) => ({ value: () => pct(st[k]), left: () => { save.setting(k, Math.max(0, Math.round((st[k] - 0.1) * 10) / 10)); app.applySettings(); audio.play('menu-move'); }, right: () => { save.setting(k, Math.min(1, Math.round((st[k] + 0.1) * 10) / 10)); app.applySettings(); audio.play('menu-move'); } });
  const cycle = (k, list, names) => ({ value: () => names[list.indexOf(st[k])] ?? String(st[k]), left: () => { save.setting(k, list[(list.indexOf(st[k]) + list.length - 1) % list.length]); app.applySettings(); }, right: () => { save.setting(k, list[(list.indexOf(st[k]) + 1) % list.length]); app.applySettings(); } });
  const LV = [2, 4, 6, 8], LVN = ['Cultist', 'Acolyte', 'High Priest', 'Elder'];
  const pwa = window.gamePwa;
  const items = [
    { id: 'music', label: 'Music volume', ...vol('music') },
    { id: 'sfx', label: 'Sound volume', ...vol('sfx') },
    { id: 'voice', label: 'Voice volume', ...vol('voice') },
    { id: 'mute', label: 'Mute all (M)', value: () => (audio.muted ? 'On' : 'Off'), left: () => audio.toggleMute(), right: () => audio.toggleMute() },
    { id: 'rounds', label: 'Rounds', ...cycle('rounds', [1, 3, 5], ['Best of 1', 'Best of 3', 'Best of 5']) },
    { id: 'timer', label: 'Round timer', ...cycle('timer', [60, 99, 0], ['60 s', '99 s', 'None']) },
    { id: 'cpu', label: 'CPU difficulty', value: () => LVN[LV.indexOf(save.data.cpuLevel)] || `Level ${save.data.cpuLevel}`,
      left: () => save.set('cpuLevel', LV[(Math.max(0, LV.indexOf(save.data.cpuLevel)) + 3) % 4]), right: () => save.set('cpuLevel', LV[(Math.max(0, LV.indexOf(save.data.cpuLevel)) + 1) % 4]) },
    { id: 'effects', label: 'Screen warps', ...cycle('effects', ['full', 'reduced', 'off'], ['Full', 'Reduced', 'Off (reduced motion)']) },
    { id: 'inputs', label: 'Show input prompts', ...cycle('showInputs', [false, true], ['Off', 'On']) },
    { id: 'vibration', label: 'Controller vibration', ...cycle('vibration', [true, false], ['On', 'Off']) },
    { id: 'openAll', label: 'Open all fighters in Versus', ...cycle('openAll', [false, true], ['Off', 'On']) },
    { id: 'fullscreen', label: 'Fullscreen', value: () => (document.fullscreenElement ? 'On' : 'Off'), pick: () => toggleFull() },
    { id: 'controls', label: 'Controls', pick: () => app.push(controlsScreen(app, { back: () => app.pop() })) },
    { id: 'report', label: 'Report a bug', pick: () => window.gameReport?.open?.(), hidden: true },
    { id: 'install', label: 'Install app', pick: () => pwa?.install?.(), hidden: true },
    { id: 'update', label: 'Check for updates', value: () => pwa?.statusLine?.() || '', pick: () => pwa?.check?.(true), hidden: true },
    { id: 'back', label: 'Back', pick: () => { audio.play('menu-back'); o.back ? o.back() : app.pop(); } },
  ];
  function toggleFull() {
    try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.(); } catch {}
  }
  const shown = items.slice();
  const refresh = () => {
    const id = shown[menu?.focus ?? 0]?.id;
    shown.splice(0, shown.length, ...items.filter((i) => !i.hidden));
    if (menu) { menu.focus = Math.max(0, shown.findIndex((i) => i.id === id)); menu.keepInView(); }
  };
  let menu = null;
  const VIS = 14;
  menu = createMenu(shown, { x: 640, y: 100, w: 640, h: 34, gap: 4, font: 24, visible: VIS });
  menu.onMove = () => audio.play('menu-move');
  return {
    name: 'settings',
    update() {
      t++;
      items.find((i) => i.id === 'report').hidden = !window.gameReport?.shown?.();
      items.find((i) => i.id === 'install').hidden = !(pwa?.canInstall?.());
      items.find((i) => i.id === 'update').hidden = !(pwa?.showApp?.() && pwa.state !== 'dev');
      refresh();
      const pick = menu.update(nav);
      if (pick === 'back') { audio.play('menu-back'); o.back ? o.back() : app.pop(); return; }
      if (pick && pick.pick) { if (pick.id !== 'back') audio.play('menu-confirm'); pick.pick(); }
      else if (pick && pick.right) pick.right();
    },
    render() {
      backdrop(ctx, t);
      text(ctx, 'Settings', 640, 70, { font: TITLE(60), color: PAL.yellow, align: 'center', stroke: PAL.abyss, lw: 8 });
      menu.draw(ctx);
      if (menu.scroll > 0) arrow(ctx, 980, 112, 0, -1, 20, PAL.dim);
      if (menu.scroll + VIS < shown.length) arrow(ctx, 980, 100 + (VIS - 1) * 38 + 17, 0, 1, 20, PAL.dim);
      const ios = pwa?.iosHint?.();
      const foot = ios ? 'To install, tap Share, then Add to Home Screen.' : pwa?.versionLine?.() || '';
      if (foot) text(ctx, foot, 640, 654, { font: FONT(16, 500), color: PAL.dim, align: 'center' });
      const note = pwa?.currentNotice?.();
      if (note) text(ctx, note, 640, 630, { font: FONT(18, 600), color: PAL.yellow, align: 'center' });
      prompts(ctx, [[[nav.glyph('left'), nav.glyph('right')], 'Change'], [nav.glyph('confirm'), 'Select'], [nav.glyph('back'), 'Back']], 640, FOOT, { h: 24 });
    },
    buttons: () => menu.buttons(),
    sub: () => shown[menu.focus]?.id,
  };
}

// ── Devices: who plays on what ──
// o: { back(), done?(), two: true }
export function devicesScreen(app, o = {}) {
  const { ctx, nav, audio, input } = app;
  let t = 0, row = 0;
  const options = () => {
    const list = ['kb:solo', 'kb:left', 'kb:laptop', 'kb:numpad'];
    for (const i of nav.padIndexes()) list.push(`pad:${i}`);
    return list;
  };
  if (o.two) autoAssign();
  function autoAssign() {
    const pads = nav.padIndexes().sort();
    if (pads.length >= 2) { input.setDevice(0, `pad:${pads[0]}`); input.setDevice(1, `pad:${pads[1]}`); }
    else if (pads.length === 1) { input.setDevice(0, 'kb:solo'); input.setDevice(1, `pad:${pads[0]}`); }
    else { input.setDevice(0, 'kb:left'); input.setDevice(1, 'kb:laptop'); }
  }
  function fix(changed) {
    // one keyboard player alone uses Solo; two share with Left half + Laptop/Numpad
    const [a, b] = input.players.map((p) => p.device);
    const other = 1 - changed;
    if (a === b) input.setDevice(other, a.startsWith('pad:') ? 'kb:solo' : (other === 0 ? 'kb:left' : 'kb:laptop'));
    const d = input.players.map((p) => p.device);
    if (d[0].startsWith('kb:') && d[1].startsWith('kb:')) {
      if (d[0] === 'kb:solo') input.setDevice(0, 'kb:left');
      if (!['kb:laptop', 'kb:numpad'].includes(d[1])) input.setDevice(1, 'kb:laptop');
    }
  }
  function cycle(p, d) {
    if (!o.two && p === 1) return;
    const list = options();
    const i = list.indexOf(input.players[p].device);
    input.setDevice(p, list[(i + d + list.length) % list.length]);
    fix(p); audio.play('menu-move');
    if (!o.two) app.p1Device = input.players[0].device; // kept for every one-player mode
  }
  // The key test is the last row: choosing it starts testing, and then every
  // key and button only lights up; just Esc or the pad's View / Share / −
  // (button 8) stops it (the prompt shows the one for the device used last), so a game key bound to Back can't leave the screen.
  const rows = o.two ? ['p0', 'p1', 'swap', 'go', 'test'] : ['p0', 'go', 'test'];
  const y0 = 200 + (rows.length - 1) * 90 + 10;
  const rowRect = (r) => (rows[r] === 'test' ? [140, y0, 1000, 104]
    : [rows[r] === 'go' || rows[r] === 'swap' ? 440 : 240, 200 + r * 90, rows[r] === 'go' || rows[r] === 'swap' ? 400 : 800, 70]);
  let testing = false, stopPad = null; // stopPad: the controller whose button 8 is down, to stop as it's let go
  const stopGlyphs = () => (nav.last.kind === 'pad' ? nav.glyph('reset') : { key: 'Escape' });
  return {
    name: 'devices',
    get typing() { return testing; }, // (M lights up here instead of muting)
    get testing() { return testing; },
    update() {
      t++;
      if (testing) {
        if (window.gameReport?.isOpen?.()) { stopPad = null; return; } // (held for a second, it reports a bug instead)
        const down = nav.events.find((e) => e.pad !== undefined && e.a === 'any' && e.button === 8);
        if (down) stopPad = down.pad;
        const let8 = stopPad !== null && !nav.padButtonHeld(stopPad, 8);
        if (let8) stopPad = null;
        if (let8 || nav.events.some((e) => e.code === 'Escape') || nav.mouse.clicked) { testing = false; audio.play('menu-back'); }
        return;
      }
      for (const e of nav.events) {
        if (e.a === 'up') { row = (row + rows.length - 1) % rows.length; audio.play('menu-move'); }
        else if (e.a === 'down') { row = (row + 1) % rows.length; audio.play('menu-move'); }
        else if (e.a === 'left' && rows[row].startsWith('p')) cycle(+rows[row][1], -1);
        else if (e.a === 'right' && rows[row].startsWith('p')) cycle(+rows[row][1], 1);
        else if (e.a === 'confirm' || e.a === 'space') act(rows[row]);
        else if (e.a === 'back') { audio.play('menu-back'); o.back?.(); return; }
      }
      const ms = nav.mouse;
      rows.forEach((r, i) => {
        const [x, y, w, h] = rowRect(i);
        const inside = (px, py) => px >= x && px <= x + w && py >= y && py <= y + h;
        if (ms.moved && inside(ms.x, ms.y)) row = i;
        if (ms.clicked && inside(ms.clicked.x, ms.clicked.y)) { row = i; if (r.startsWith('p')) cycle(+r[1], ms.clicked.x < x + w / 2 ? -1 : 1); else act(r); }
      });
    },
    render() {
      backdrop(ctx, t);
      text(ctx, 'Devices', 640, 90, { font: TITLE(60), color: PAL.yellow, align: 'center', stroke: PAL.abyss, lw: 8 });
      text(ctx, o.two ? 'Who plays on what' : 'Player 1 plays on', 640, 140, { font: FONT(22, 500), color: PAL.dim, align: 'center' });
      rows.forEach((r, i) => {
        if (r === 'test') return; // (drawn below)
        const [x, y, w, h] = rowRect(i);
        const f = i === row;
        clay(ctx, x, y, w, h, { fill: f ? 'rgba(95,70,150,0.97)' : 'rgba(42,35,80,0.9)', edge: f ? PAL.yellow : 'rgba(14,10,26,0.9)', r: 20, lw: f ? 4 : 3 });
        if (r.startsWith('p')) {
          const p = +r[1];
          text(ctx, `Player ${p + 1}`, x + 30, y + 45, { font: FONT(26, 700), color: p ? PAL.lilac : PAL.green });
          text(ctx, deviceName(input.players[p].device), x + w / 2 + 80, y + 45, { font: FONT(26, 600), align: 'center', color: f ? PAL.yellow : PAL.bone });
          if (f) { arrow(ctx, x + 310, y + 36, -1, 0, 22, PAL.yellow); arrow(ctx, x + w - 34, y + 36, 1, 0, 22, PAL.yellow); }
        } else text(ctx, r === 'swap' ? 'Swap players' : o.two ? 'Continue' : 'Done', x + w / 2, y + 44, { font: FONT(26, 700), align: 'center' });
      });
      // key test strip (a row: choose it to start testing)
      const ft = rows[row] === 'test';
      clay(ctx, 140, y0, 1000, 104, { fill: testing ? 'rgba(42,35,80,0.95)' : 'rgba(18,14,34,0.85)', r: 18, edge: testing || ft ? PAL.yellow : 'rgba(14,10,26,0.9)', lw: testing || ft ? 4 : 3 });
      text(ctx, testing ? 'Key test: press keys or buttons to see them light up' : 'Key test: choose this to try your keys and buttons', 160, y0 + 28, { font: FONT(17, 600), color: testing || ft ? PAL.yellow : PAL.dim });
      let x = 160;
      if (testing) {
        for (const k of input.held().slice(0, 12)) x += keycap(ctx, k, x, y0 + 42, 30) + 6;
        for (const i of nav.padIndexes()) {
          for (let b = 0; b < 16; b++) if (nav.padButtonHeld(i, b)) x += padGlyph(ctx, nav.padFam(i), b, x, y0 + 42, 30) + 6;
          const [ax, ay] = nav.padAxes(i);
          if (Math.hypot(ax, ay) > 0.25) { ctx.fillStyle = '#3a3150'; rr(ctx, x, y0 + 42, 30, 30, 15); ctx.fill(); arrow(ctx, x + 15, y0 + 57, Math.abs(ax) > 0.38 ? Math.sign(ax) : 0, Math.abs(ay) > 0.38 ? Math.sign(ay) : 0, 18, PAL.bone); x += 36; }
        }
      }
      if (o.two) text(ctx, 'Two people on one keyboard can drop presses; controllers are best.', 640, y0 + 94, { font: FONT(16, 500), color: PAL.grey, align: 'center' });
      if (testing) prompts(ctx, [[stopGlyphs(), 'Stop the key test']], 640, FOOT, { h: 24 });
      else prompts(ctx, [[[nav.glyph('left'), nav.glyph('right')], 'Change'], [nav.glyph('confirm'), rows[row] === 'test' ? 'Start the key test' : 'Select'], [nav.glyph('back'), 'Back']], 640, FOOT, { h: 24 });
    },
    buttons: () => rows.map((r, i) => { const [x, y, w, h] = rowRect(i); return { label: r, x, y, w, h }; }),
    sub: () => ({ devices: input.players.map((p) => p.device), row: rows[row], testing }),
  };
  function act(r) {
    if (r === 'swap') { const a = input.players[0].device; input.setDevice(0, input.players[1].device); input.setDevice(1, a); fix(0); audio.play('menu-confirm'); }
    else if (r === 'go') { audio.play('menu-confirm'); (o.done || o.back)?.(); }
    else if (r === 'test') { testing = true; stopPad = null; audio.play('menu-confirm'); }
    else cycle(+r[1], 1);
  }
}
