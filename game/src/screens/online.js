// screens/online.js: the screens of online play (design/GAME_DESIGN.md, "Online
// play", "Screens"): Play online, Your room, Join a room, waiting, every reason
// it can't connect, picking (the select screen with the friend's side live), the
// VS screen and the results. The connection and the match are ../online.js
// (app.online); the fight is online-battle.js.

import { PAL, FONT, TITLE, backdrop, clay, text, para, prompts, shade, FOOT } from '../ui/kit.js';
import { createMenu, sigil } from '../ui/menu.js';
import { createGuard } from '../ui/guard.js';
import { choiceScreen } from './front.js';
import { selectScreen } from './select.js';
import { vsScreen, resultsScreen, pickQuote } from './match.js';
import { codeIn } from '../online.js';

const LETTERS = 'BCDFGHJKLMNPQRSTVWXZ';
const playAlone = 'You can still play on your own.';
const toVersus = (app) => app.modes.versus();
const toOnline = (app) => app.go(app.screens.online());

export function onlineMenuScreen(app) {
  return choiceScreen(app, {
    title: 'Play online', name: 'online', music: 'title',
    subtitle: 'Make a room and send your friend the link, or join theirs.',
    items: [
      { label: 'Make a room', hint: 'You get a five-letter code and a link to send.', pick: () => app.online.create() },
      { label: 'Join a room', hint: 'You need the five-letter code your friend gave you.', pick: () => app.go(app.screens.onlineJoin()) },
      { label: 'Back', pick: () => toVersus(app) },
    ],
    back: () => toVersus(app),
  });
}

// Five clay tiles with a room's code (or what's typed of it).
function tiles(ctx, code, y, { size = 104, cursor = -1, t = 0, shake = 0 } = {}) {
  const gap = 16, x0 = 640 - (5 * size + 4 * gap) / 2 + (shake ? (Math.floor(shake / 3) % 2 ? 7 : -7) : 0);
  for (let i = 0; i < 5; i++) {
    const x = x0 + i * (size + gap), on = i === cursor, ch = code[i];
    const lump = [3, -4, 2, -2, 4][i];
    clay(ctx, x, y + (ch ? lump : 0), size, size * 1.12, {
      fill: ch ? '#c98a4a' : 'rgba(18,14,34,0.75)', edge: on ? PAL.yellow : 'rgba(14,10,26,0.9)', lw: on ? 5 : 4, r: 22, glow: on ? 'rgba(224,192,64,0.45)' : null,
    });
    if (ch) text(ctx, ch, x + size / 2, y + lump + size * 0.88, { font: FONT(Math.round(size * 0.86), 700), color: '#fff1cf', align: 'center', stroke: '#5a3216', lw: 9 });
    else if (on && t % 60 < 34) { ctx.fillStyle = PAL.yellow; ctx.fillRect(x + size * 0.28, y + size * 0.86, size * 0.44, 6); }
  }
}

// ── over any online screen: the friend gone, our own connection lost, "Leave the room?" ──
// The first two come up by themselves, mid-attack in a fight, where Light is Confirm: so
// nothing is focused, nothing counts until all is let go (ui/guard.js), then a direction
// reaches Leave (Escape goes straight on), and leaving is asked about.
function createOverlay(app, { fight = false } = {}) {
  const { ctx, nav, audio, online } = app;
  let asking = null, menu = null, was = '';
  const guard = createGuard(nav);
  // What is wrong by itself; the question it led to goes away with it.
  const trouble = () => (online.lost ? 'lost' : online.goneFor !== null ? 'gone' : '');
  const state = () => {
    const now = trouble();
    if (asking?.from && asking.from !== now) asking = null;
    return online.leaving ? 'leaving' : asking && asking.from === now ? 'ask' : now;
  };
  function ask({ title = 'Leave the room?', words = 'The match with your friend ends.', from = '' } = {}) {
    const m = createMenu([{ id: 'stay', label: 'Stay' }, { id: 'leave', label: 'Leave' }], { x: 640, y: 380, w: 300, h: 52, gap: 14, font: 26 });
    m.onMove = () => audio.play('menu-move');
    asking = { menu: m, title, words, from };
  }
  const outcome = () => (!fight ? 'The match with your friend ends.' : trouble() === 'gone' ? `Stay, and you win if they aren't back in ${online.goneFor}.` : 'Your friend wins.');
  return {
    get kind() { return state(); },
    ask,
    // True while it has the controls.
    update() {
      const k = state();
      if (k !== was) {
        was = k;
        if (k === 'ask' && !asking.from) guard.arm(0, 8); else guard.arm(); // (a question the player asked for: sooner)
        menu = null;
        if (k === 'lost' || k === 'gone') { menu = createMenu([{ id: 'leave', label: 'Leave' }], { x: 640, y: 414, w: 260, h: 52, font: 26 }); menu.focus = -1; menu.onMove = () => audio.play('menu-move'); }
      }
      if (!k) return false;
      if (k === 'leaving') return true;
      const now = guard.pass();
      if (k === 'ask') {
        const pick = asking.menu.update(now);
        if (pick === 'back' || pick?.id === 'stay') { asking = null; audio.play('menu-back'); }
        else if (pick?.id === 'leave') { audio.play('menu-confirm'); asking = null; online.leave(); }
        return true;
      }
      // (Medium is Back too: only Escape itself, or a controller's Start, asks)
      const out = now.events.some((e) => e.esc || e.a === 'start');
      const events = now.events.filter((e) => e.a !== 'back').map((e) => (menu.focus < 0 && /^(up|left|right)$/.test(e.a) ? { ...e, a: 'down' } : e));
      const pick = menu.update({ events, from: now.from, mouse: now.mouse });
      if (out || pick) { audio.play('menu-confirm'); ask({ title: 'Leave the match?', words: outcome, from: k }); }
      return true;
    },
    draw() {
      const k = state();
      if (!k) return;
      shade(ctx, k === 'leaving' ? 0.5 : 0.62);
      if (k === 'leaving') { text(ctx, 'Leaving…', 640, 370, { font: TITLE(56), color: PAL.yellow, align: 'center', stroke: PAL.abyss, lw: 8 }); return; }
      const h = k === 'ask' ? 350 : 318;
      clay(ctx, 270, 218, 740, h, { fill: 'rgba(42,35,80,0.97)', glow: 'rgba(224,192,64,0.35)', r: 24 });
      if (k === 'ask') {
        text(ctx, asking.title, 640, 290, { font: TITLE(52), color: PAL.yellow, align: 'center' });
        text(ctx, typeof asking.words === 'function' ? asking.words() : asking.words, 640, 340, { font: FONT(24, 500), align: 'center', maxW: 700 });
        asking.menu.draw(ctx);
      } else {
        text(ctx, k === 'lost' ? 'Reconnecting…' : 'Waiting for your friend to come back…', 640, k === 'lost' ? 298 : 284, { font: TITLE(k === 'lost' ? 56 : 42), color: PAL.yellow, align: 'center', maxW: 700 });
        if (k === 'lost') text(ctx, 'Your connection dropped. The room keeps your place for 30 seconds.', 640, 354, { font: FONT(22, 500), align: 'center', maxW: 700 });
        else {
          text(ctx, `${online.goneFor}`, 640, 352, { font: FONT(56, 700), align: 'center' });
          text(ctx, fight ? 'If they don\'t, you win.' : 'If they don\'t, the match ends.', 640, 388, { font: FONT(22, 500), align: 'center' });
        }
        menu?.draw(ctx);
      }
      const G = (a) => nav.glyph(a);
      const row = k === 'ask' ? [[G('confirm'), 'Select'], [G('back'), 'Stay']]
        : menu?.focus === 0 ? [[G('confirm'), 'Leave']] : [[G('start'), 'Leave']];
      prompts(ctx, row, 640, 218 + h - 40, { h: 24 });
    },
    buttons: () => (state() === 'ask' ? asking.menu.buttons() : menu?.buttons() || null),
  };
}
export { createOverlay };

// ── Your room ──
export function roomScreen(app) {
  const { ctx, nav, audio, online, post } = app;
  let t = 0, said = '', saidT = 0, box = null;
  const link = online.link(), code = online.code;
  const items = [{ id: 'copy', label: 'Copy link' }, ...(navigator.share ? [{ id: 'share', label: 'Share' }] : []), { id: 'back', label: 'Back' }];
  const menu = createMenu(items, { x: 640, y: 446, w: 230, h: 54, cols: items.length, colGap: 22, font: 26 });
  menu.onMove = () => audio.play('menu-move');
  const ov = createOverlay(app);
  app.music('select');
  const place = `${location.host}${location.pathname.replace(/index\.html$/, '').replace(/\/$/, '')}`;
  const LINK = [290, 362, 700, 44];

  // A real, selected text box over the link, when the page may not copy by itself.
  function selectLink() {
    if (!box) {
      box = document.createElement('input');
      box.readOnly = true; box.value = link;
      box.setAttribute('aria-label', 'The link to your room');
      Object.assign(box.style, { position: 'absolute', zIndex: 3, boxSizing: 'border-box', textAlign: 'center', border: '3px solid #e0c040', borderRadius: '10px', background: '#efe3c8', color: '#1b1530', fontFamily: 'Fredoka, sans-serif', fontWeight: '600', outline: 'none', userSelect: 'text', webkitUserSelect: 'text' });
      document.getElementById('stage').append(box);
    }
    setBox();
    box.focus(); box.select();
  }
  function setBox() {
    if (!box) return;
    const r = post.rect(), k = r.w / 1280;
    Object.assign(box.style, { left: `${r.x + LINK[0] * k}px`, top: `${r.y + LINK[1] * k}px`, width: `${LINK[2] * k}px`, height: `${LINK[3] * k}px`, fontSize: `${20 * k}px` });
  }
  async function copy() {
    let ok = false;
    try { await navigator.clipboard.writeText(link); ok = true; } catch {}
    if (!online.active || app.top !== me) return;
    if (ok) { said = 'Link copied. Paste it to your friend.'; box?.remove(); box = null; document.getElementById('scene').focus(); } else { selectLink(); said = 'Press Ctrl+C, or read your friend the code'; }
    saidT = t;
  }
  async function share() {
    try { await navigator.share({ title: 'Eldritch Clayhem', text: 'Fight me in Eldritch Clayhem!', url: link }); } catch (e) { if (e?.name !== 'AbortError') copy(); }
  }
  const me = {
    name: 'online-room', online: true,
    leave() { box?.remove(); box = null; },
    update() {
      t++;
      if (ov.update()) return;
      const pick = menu.update(nav);
      if (pick === 'back' || pick?.id === 'back') { audio.play('menu-back'); online.leave(() => toOnline(app)); return; }
      if (pick?.id === 'copy') { audio.play('menu-confirm'); copy(); }
      if (pick?.id === 'share') { audio.play('menu-confirm'); share(); }
    },
    render() {
      setBox();
      backdrop(ctx, t);
      text(ctx, 'Your room', 640, 96, { font: TITLE(68), color: PAL.yellow, align: 'center', stroke: PAL.abyss, lw: 9 });
      text(ctx, 'Send your friend the link, or read them the code', 640, 138, { font: FONT(23, 500), align: 'center' });
      tiles(ctx, code, 166);
      text(ctx, 'The link', 640, 346, { font: FONT(18, 600), color: PAL.dim, align: 'center' });
      clay(ctx, ...LINK, { fill: 'rgba(18,14,34,0.8)', r: 12, lw: 3 });
      text(ctx, link.replace(/^https?:\/\//, ''), 640, 391, { font: FONT(21, 600), align: 'center', maxW: LINK[2] - 30 });
      menu.draw(ctx);
      if (said) text(ctx, said, 640, 534, { font: FONT(22, 600), color: PAL.green, align: 'center', stroke: PAL.abyss, lw: 5 });
      ctx.globalAlpha = 0.65 + 0.35 * Math.abs(Math.sin(Math.floor(t / 5) / 5));
      text(ctx, 'Waiting for your friend…', 640, 580, { font: FONT(28, 700), color: PAL.yellow, align: 'center' });
      ctx.globalAlpha = 1;
      text(ctx, 'Come back to this tab once you\'ve sent it.', 640, 611, { font: FONT(20, 500), align: 'center' });
      text(ctx, `With the code: they go to ${place}, then Versus, Play online, Join a room.`, 640, 650, { font: FONT(18, 500), color: PAL.dim, align: 'center', maxW: 1200 });
      prompts(ctx, [[nav.glyph('confirm'), 'Select'], [nav.glyph('back'), 'Close the room']], 640, FOOT, { h: 24 });
      ov.draw();
    },
    buttons: () => ov.buttons() || menu.buttons(),
    sub: () => ({ code, link, said }),
  };
  return me;
}

// ── Join a room ──
export function joinScreen(app, o = {}) {
  const { ctx, nav, audio, online } = app;
  let t = 0, code = '', shake = 0, say = '';
  const items = [...LETTERS].map((l) => ({ id: l, label: l }));
  items.push({ id: 'del', label: 'Delete' }, { id: 'join', label: 'Join', disabled: true }, { id: 'back', label: 'Back' }, { id: 'none', label: '', hidden: true, disabled: true });
  const menu = createMenu(items, { x: 640, y: 372, w: 96, h: 54, gap: 12, cols: 8, colGap: 36, font: 26 });
  menu.onMove = () => audio.play('menu-move');
  const joinItem = items.find((i) => i.id === 'join');
  const set = (c) => {
    code = c; say = '';
    const full = code.length === 5;
    if (full && joinItem.disabled) menu.focus = items.indexOf(joinItem);
    joinItem.disabled = !full;
    if (!full && menu.focus === items.indexOf(joinItem)) menu.focus = 0;
  };
  const no = (msg) => { shake = 18; say = msg; audio.play('menu-back'); };
  const add = (l) => { if (code.length < 5) { set(code + l); audio.play('menu-move'); } else no('Five letters: Delete takes one back'); };
  const del = () => { if (code) { set(code.slice(0, -1)); audio.play('menu-back'); } };
  const go = () => { if (code.length === 5) { audio.play('menu-confirm'); online.join(code); } else no('The code has five letters'); };
  if (o.code) set(o.code);
  // Letters go by what the key types (any keyboard layout), not by its place.
  function onKey(e) {
    if (e.ctrlKey || e.metaKey || e.altKey || window.gameReport?.isOpen?.()) return;
    if (e.key === 'Backspace') { e.preventDefault(); del(); return; }
    if (!/^[a-z]$/i.test(e.key) || e.repeat) return;
    const l = e.key.toUpperCase();
    if (LETTERS.includes(l)) add(l); else no(`Codes never have ${/[AEIOU]/.test(l) ? 'vowels' : `the letter ${l}`}`);
  }
  function onPaste(e) {
    if (window.gameReport?.isOpen?.()) return;
    const c = codeIn(e.clipboardData?.getData('text') || '');
    if (c) { set(c); audio.play('menu-confirm'); } else no('There\'s no room code in that');
  }
  return {
    name: 'online-join', typing: true,
    enter() { addEventListener('keydown', onKey); addEventListener('paste', onPaste); },
    leave() { removeEventListener('keydown', onKey); removeEventListener('paste', onPaste); },
    update() {
      t++; if (shake) shake--;
      // On this screen letters are letters: of the keyboard only arrows, Enter and Escape steer.
      const events = nav.events.filter((e) => !e.code || /^Arrow|^Enter$|^NumpadEnter$|^Escape$/.test(e.code));
      // Enter joins once the code is whole, wherever the letter pad's cursor is.
      if (code.length === 5 && events.some((e) => e.a === 'confirm' && e.code)) { go(); return; }
      const pick = menu.update({ events: events.filter((e) => !(e.a === 'confirm' && e.code && code)), from: nav.from, mouse: nav.mouse });
      if (pick === 'back' || pick?.id === 'back') { audio.play('menu-back'); toOnline(app); return; }
      if (!pick) return;
      if (pick.id === 'del') del(); else if (pick.id === 'join') go(); else add(pick.id);
    },
    render() {
      backdrop(ctx, t);
      text(ctx, 'Join a room', 640, 100, { font: TITLE(68), color: PAL.yellow, align: 'center', stroke: PAL.abyss, lw: 9 });
      const onPad = nav.last.kind === 'pad';
      text(ctx, onPad ? 'Pick the letters of the code your friend gave you' : 'Type the code your friend gave you, or paste their link', 640, 146, { font: FONT(23, 500), align: 'center' });
      tiles(ctx, code, 180, { size: 112, cursor: code.length < 5 ? code.length : -1, t, shake });
      if (say) text(ctx, say, 640, 348, { font: FONT(20, 600), color: PAL.yellow, align: 'center' });
      menu.draw(ctx);
      if (!onPad) text(ctx, 'With a mouse or a controller, pick the letters here.', 640, 604, { font: FONT(18, 500), color: PAL.dim, align: 'center' });
      prompts(ctx, [[nav.glyph('confirm'), nav.last.kind === 'pad' ? 'Pick' : 'Join'], [nav.glyph('back'), 'Back'], ...(nav.last.kind === 'pad' ? [] : [[{ key: 'Backspace' }, 'Delete']])], 640, FOOT, { h: 24 });
    },
    buttons: () => menu.buttons(),
    sub: () => ({ code, say }),
  };
}

// ── "Connecting…" and other short waits, with a way back ──
export function waitScreen(app, o) {
  const { ctx, nav, audio, online } = app;
  let t = 0;
  const menu = createMenu([{ id: 'back', label: 'Back' }], { x: 640, y: 460, w: 240, h: 54, font: 26 });
  const ov = createOverlay(app);
  return {
    name: 'online-wait', online: true,
    update() {
      t++;
      if (ov.update()) return;
      const pick = menu.update(nav);
      if (pick && t > 10) { audio.play('menu-back'); online.leave(() => toOnline(app)); }
    },
    render() {
      backdrop(ctx, t);
      text(ctx, o.text, 640, 300, { font: TITLE(60), color: PAL.yellow, align: 'center', stroke: PAL.abyss, lw: 9, maxW: 1160 });
      for (let i = 0; i < 3; i++) sigil(ctx, 604 + i * 36, 372 - (Math.floor(t / 8) % 3 === i ? 10 : 0), t + i * 9);
      if (t > 40) menu.draw(ctx);
      prompts(ctx, [[nav.glyph('back'), 'Back']], 640, FOOT, { h: 24 });
      ov.draw();
    },
    buttons: () => ov.buttons() || menu.buttons(),
    sub: () => o.text,
  };
}

// ── can't connect (and lost): why, and where to go ──
// o: { why, code, was: 'in' (was in the room) | 'create' | 'join' | 'resume' }
export function problemScreen(app, o) {
  const { online } = app;
  const back = { label: 'Back', pick: () => toOnline(app) };
  const make = { label: 'Make a room', pick: () => online.create() };
  const again = { label: 'Try again', pick: () => (o.was === 'resume' ? online.resume() || toOnline(app) : o.code ? online.join(o.code) : online.create()) };
  const enter = { label: 'Enter a code', pick: () => app.go(app.screens.onlineJoin()) };
  const inRoom = o.was === 'in';
  const P = {
    unreachable: ['Online play isn\'t available right now', `Try again later. ${playAlone}`, [again, back]],
    full: ['That room is full', 'Already open in another tab or on another device? Ask your friend for a new room.', [enter, make, back]],
    unknown: inRoom || o.was === 'resume' ? ['That room has closed', 'A room closes when nobody plays in it for ten minutes. Make a new room.', [make, back]]
      : ['No such room', 'Check the code, or make a new room. A room closes after ten quiet minutes.', [{ ...enter, label: 'Check the code', pick: () => app.go(app.screens.onlineJoin({ code: o.code })) }, make, back]],
    over: ['That match is over', 'Ask your friend for a new room, or make one and send them the link.', [make, enter, back]],
    busy: ['Too many new rooms', 'A lot of rooms were just made from here. Try again in a minute.', [again, back]],
    update: ['A new version is out', 'Your copy of the game is out of date: reload to play online.', [{ label: 'Reload', pick: () => app.go(updateScreen(app, o)) }, back]],
    lost: ['Lost the connection', 'The room kept your place for 30 seconds.', [make, back]],
  };
  const [title, subtitle, items] = P[o.why] || P.unreachable;
  // (lost mid-fight: it comes up while the player is attacking)
  return choiceScreen(app, { name: 'online-problem', title, subtitle, items, back: back.pick, music: 'title', guarded: inRoom });
}

function updateScreen(app, o) {
  const { ctx, nav, audio, online } = app;
  let t = 0, none = false, gone = false;
  const menu = createMenu([{ id: 'back', label: 'Back' }], { x: 640, y: 440, w: 240, h: 54, font: 26 });
  online.reload(o.code).then(() => { none = true; if (!gone) online.clearInvite(); });
  return {
    name: 'online-update', online: true,
    leave() { gone = true; online.clearInvite(); },
    update() { t++; if (menu.update(nav)) { audio.play('menu-back'); toOnline(app); } },
    render() {
      backdrop(ctx, t);
      text(ctx, none ? 'No new version yet' : 'Getting the update…', 640, 280, { font: TITLE(60), color: PAL.yellow, align: 'center', stroke: PAL.abyss, lw: 9 });
      if (none) para(ctx, `Try again in a few minutes. ${o.code ? `Your friend's code is ${o.code}.` : ''} ${playAlone}`, 290, 340, 700, { font: FONT(24, 500), lh: 32, align: 'center' });
      else for (let i = 0; i < 3; i++) sigil(ctx, 604 + i * 36, 350 - (Math.floor(t / 8) % 3 === i ? 10 : 0), t + i * 9);
      menu.draw(ctx);
      prompts(ctx, [[nav.glyph('back'), 'Back']], 640, FOOT, { h: 24 });
    },
    buttons: () => menu.buttons(),
    sub: () => (none ? 'none' : 'getting'),
  };
}

// A local screen inside the online flow: the overlays go over it, and Back asks first.
function framed(app, inner, name, { ownBack = false, runs = false } = {}) {
  const ov = createOverlay(app);
  const ask = () => { app.audio.play('menu-confirm'); ov.ask(); };
  return {
    name, online: true, ask,
    enter: () => inner.enter?.(), leave: () => inner.leave?.(),
    update() {
      if (ov.update()) { if (runs) inner.update(); return; } // (loading goes on behind the question)
      if (!ownBack && app.nav.events.some((e) => e.a === 'back')) { ask(); return; }
      inner.update();
    },
    render() { inner.render(); ov.draw(); },
    buttons: () => ov.buttons() || inner.buttons?.() || [],
    sub: () => ({ ...(inner.sub?.() || {}), overlay: ov.kind }),
  };
}

// ── picking: the select screen, with the friend's side live ──
export function onlinePickScreen(app) {
  const { online, audio } = app;
  let ticked = 0;
  const line = () => {
    const m = online.picking();
    if (m.you.countdown !== null) {
      if (m.you.countdown !== ticked) { ticked = m.you.countdown; audio.play('timer-tick'); }
      return { text: `Locking in your god in ${m.you.countdown}`, big: true };
    }
    if (online.arrived) return { text: 'Your friend is here!', big: true };
    if (m.you.locked && !m.friend.locked) return { text: 'Waiting for your friend to lock in…' };
    if (!m.you.locked && m.friend.locked) return { text: 'Your friend is ready' };
    return null;
  };
  let me = null;
  const inner = selectScreen(app, {
    kind: 'online', title: 'Choose your god', allowLocked: true,
    online: { you: online.you, read: online.picking, change: online.choose, line },
    back: () => me.ask(),
  });
  me = framed(app, inner, 'online-pick', { ownBack: true });
  return me;
}

// ── VS: You and Friend. o: { gods, looks, changed, stage, min } ──
export function onlineVsScreen(app, o) {
  const { online } = app;
  const labels = [0, 1].map((i) => (i === online.you ? 'You' : 'Friend'));
  if (o.changed) labels[1] += ' (in the other colour)';
  return framed(app, vsScreen(app, {
    p1: o.gods[0], p2: o.gods[1], stage: o.stage, looks: o.looks, labels,
    online: { min: o.min, ready: () => online.ready(), get waiting() { return online.match()?.friend.loaded ? 'Ready' : 'Waiting for your friend…'; } },
  }), 'online-vs', { runs: true });
}

// ── results. o: what online.js finish() made: { winner, note, friendLeft, begun, gods, looks, stage, perfect } ──
export function onlineResultsScreen(app, o) {
  const { online, audio } = app;
  const you = online.you, won = o.winner === you, none = o.winner !== 0 && o.winner !== 1;
  let heard = false;
  const ov = createOverlay(app);
  // Asked for a rematch and still waiting for the answer: leaving is asked about.
  const maybeGone = () => online.againFor > (online.friendHere ? 60 : 20);
  const pending = () => (online.again === 'asked' || online.again === 'connecting') && online.friendHere !== false && !online.closed && !maybeGone();
  const leave = () => { if (pending()) ov.ask({ title: 'Leave the room?', words: 'You asked your friend for a rematch.' }); else online.leave(); };
  const rematch = () => online.rematch(false);
  const live = (items) => {
    const [a, b] = online.score;
    // Gone: the server says so, or (one that doesn't say) this is why the match ended.
    const again = online.again, here = online.friendHere, asked = again === 'asked' || again === 'connecting';
    const late = asked && maybeGone();
    const gone = online.closed || here === false || (here === null && o.friendLeft) || late;
    const [first, second, last] = items;
    let status = '';
    if (gone) {
      first.label = 'Make a new room'; first.disabled = false; first.pick = () => online.create();
      second.hidden = second.disabled = true;
      status = online.closed ? 'The room has closed.' : here === false || o.friendLeft ? (o.friendLeft ? '' : 'Your friend left.') : 'They may have gone.';
    } else {
      first.label = 'Rematch'; first.pick = rematch; second.hidden = false;
      first.disabled = second.disabled = asked;
      if (asked) status = again === 'connecting' ? 'Reconnecting…' : 'Waiting for your friend…';
      else if (again === 'unreachable') status = 'Can\'t reach the room. Try again.';
      else if (online.friendAgain) { status = 'Your friend wants a rematch!'; if (!heard) { heard = true; audio.play('unlock'); } }
      else if (o.friendLeft) status = 'Your friend is back.';
    }
    last.disabled = false;
    return { score: a || b || o.begun ? `You ${a} – ${b} Friend` : '', status };
  };
  const inner = resultsScreen(app, {
    gods: o.gods, looks: o.looks, stage: o.stage, winner: none || !o.begun ? null : o.winner, perfect: o.perfect && won && !o.note,
    title: !o.begun && o.friendLeft ? 'Your friend left' : o.winner === 'draw' ? 'Draw' : none ? 'No result' : won ? 'You win' : 'You lose',
    note: !o.begun && o.friendLeft ? 'Before the fight began' : o.note,
    drawText: o.winner === 'draw' && o.begun ? undefined : '', humanLost: !won,
    quote: none ? '' : pickQuote(o.gods[o.winner]),
    buttons: [
      { label: 'Rematch', pick: rematch },
      { label: 'Change god', pick: () => online.rematch(true) },
      { label: 'Leave', pick: leave },
    ],
    live,
  });
  return {
    ...inner, name: 'online-results', online: true,
    update() { if (!ov.update()) inner.update(); },
    render() { inner.render(); ov.draw(); },
    buttons: () => ov.buttons() || inner.buttons(),
    sub: () => ({ ...o, again: online.again, friendAgain: online.friendAgain, closed: online.closed, friendHere: online.friendHere, overlay: ov.kind, score: online.score.slice() }),
  };
}
