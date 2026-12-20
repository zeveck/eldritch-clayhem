// screens/info.js: How to Play (4 pages, read from the current bindings),
// the Gallery (endings seen, story cards, every god's Move List), and the
// Credits.

import { PAL, FONT, TITLE, backdrop, clay, text, para, prompts, keycap, padGlyph, arrow, cover, contain, shade, img, logo, FOOT } from '../ui/kit.js';
import { createMenu } from '../ui/menu.js';
import { drawStrike, drawIdle, strikeBox } from '../ui/preview.js';
import { createMoveListView } from '../ui/movelist.js';
import { ORDER, godInfo, portraitUrl } from '../data/gods.js';
import { cardsScreen } from './cards.js';
import TEXT from '../story-text.js';

// ── How to Play ──
const PAGES = [
  { title: 'Moving and blocking', pics: ['idle', '2L'] },
  { title: 'Attacks, chains and throws', pics: ['5L', '5M', '5H', '5E'] },
  { title: 'Specials and Dread', pics: ['special1', 'special2', 'special3'] },
  { title: 'Madness, Snap Out and Horror', pics: ['madness', 'horror'] },
];

export function howtoScreen(app, o = {}) {
  const { ctx, nav, audio, input } = app;
  let t = 0, page = 0;
  if (!app.save.data.howtoSeen) app.save.set('howtoSeen', true); // then "How to Play first?" isn't asked
  const solo = input.controls.solo, left = input.controls.left, pad = input.controls.pad;
  const fam = () => nav.fam();
  const K = (c, a) => ({ key: c.keys(a)[0] });
  const P = (a) => ({ pad: pad.pad(a)[0], fam: fam() });
  // glyph line: drawn icons and words, left to right
  function line(items, x, y, h = 30) {
    for (const it of items) {
      if (typeof it === 'string' && /^[.,]/.test(it)) x -= 5; // punctuation hugs the key before it
      if (typeof it === 'string') { text(ctx, it, x, y + h * 0.74, { font: FONT(22, 500) }); ctx.font = FONT(22, 500); x += ctx.measureText(it).width + 8; }
      else if (it.dir) { arrow(ctx, x + h / 2, y + h / 2, it.dir[0], it.dir[1], h * 0.7, PAL.yellow); x += h + 2; }
      else if (it.key) x += keycap(ctx, it.key, x, y, h) + 6;
      else x += padGlyph(ctx, it.fam, it.pad, x, y, h) + 6;
    }
    return x;
  }
  function twoByTwo(c, x, y, title) {
    text(ctx, title, x + 70, y - 12, { font: FONT(16, 600), color: PAL.dim, align: 'center' });
    const pos = [['light', 0, 0], ['medium', 1, 0], ['heavy', 0, 1], ['eldritch', 1, 1]];
    for (const [a, cx, cy] of pos) {
      keycap(ctx, c.keys(a)[0], x + cx * 74, y + cy * 66, 40);
      text(ctx, a[0].toUpperCase() + a.slice(1), x + cx * 74 + 20, y + cy * 66 + 56, { font: FONT(13, 600), color: PAL.dim, align: 'center' });
    }
  }
  function diamond(x, y) {
    text(ctx, 'Controller', x, y - 12, { font: FONT(16, 600), color: PAL.dim, align: 'center' });
    const pos = [['medium', 0, 0], ['light', -1, 1], ['eldritch', 1, 1], ['heavy', 0, 2]];
    for (const [a, dx, dy] of pos) {
      const b = pad.pad(a)[0];
      padGlyph(ctx, fam(), b, x - 20 + dx * 52, y + dy * 44, 40);
      const lx = dx < 0 ? x - 78 : dx > 0 ? x + 78 : x + 28;
      text(ctx, a[0].toUpperCase() + a.slice(1), lx, y + dy * 44 + 25, { font: FONT(13, 600), color: PAL.dim, align: dx < 0 ? 'right' : 'left' });
    }
  }
  const body = [
    () => {
      let y = 200;
      line(['Walk with', K(solo, 'left'), K(solo, 'right'), 'or', P('left'), P('right'), '. Jump with', K(solo, 'up'), ', crouch with', K(solo, 'down'), '.'], 430, y); y += 56;
      // Dash: the controller's dash button only for a controller player (the
      // device used last); the keyboard has none unless one is bound.
      const kbDash = solo.keys('dash').length ? [', or hold', K(solo, 'dash'), 'and a direction'] : [];
      line(nav.last.kind === 'pad' ? ['Dash: double-tap forward / back, or hold', P('dash'), 'and a direction.']
        : kbDash.length ? ['Dash: double-tap forward / back', ...kbDash, '.'] : ['Dash: double-tap forward / back.'], 430, y); y += 56;
      line(['Block: hold', { dir: [-1, 0] }, 'back, away from your foe.'], 430, y); y += 56;
      line(['Low attacks: hold', { dir: [-1, 1] }, 'down-back.'], 430, y); y += 56;
      para(ctx, 'Jump-ins and overhead specials must be blocked standing. A blocked hit costs no health, only a little Dread.', 430, y + 22, 780, { font: FONT(22, 500), color: PAL.dim, lh: 30 });
    },
    () => {
      twoByTwo(solo, 440, 210, 'Keyboard');
      twoByTwo(left, 660, 210, 'Shared keyboard (P1)');
      diamond(1000, 210);
      let y = 390;
      line(['Chain', K(solo, 'light'), K(solo, 'medium'), K(solo, 'heavy'), K(solo, 'eldritch'), 'in order, on hit or block.'], 430, y); y += 50;
      line(['Throw up close:', K(solo, 'throw'), P('throw'), 'or Light + Medium together.'], 430, y); y += 50;
      line(['Break a throw: press Throw just as you are grabbed.'], 430, y); y += 50;
      line(['Hold', { dir: [-1, 0] }, 'back while throwing to throw backwards.'], 430, y);
    },
    () => {
      let y = 200;
      line([{ dir: [0, 1] }, { dir: [1, 1] }, { dir: [1, 0] }, '+ a button: quarter forward.'], 430, y); y += 50;
      line([{ dir: [0, 1] }, { dir: [-1, 1] }, { dir: [-1, 0] }, '+ a button: quarter back.'], 430, y); y += 50;
      line([{ dir: [1, 0] }, { dir: [0, 1] }, { dir: [1, 1] }, '+ a button: dragon punch, good against jumps.'], 430, y); y += 50;
      para(ctx, 'Every god has three specials: see each one\'s Move List (pause, or hold Snap Out on the select screen). Any normal cancels into a special.', 430, y + 22, 780, { font: FONT(22, 500), lh: 30 }); y += 110;
      para(ctx, 'The Dread meter under your health fills as you hit, get hit, block and walk forward. It carries over between rounds.', 430, y, 780, { font: FONT(22, 500), color: PAL.dim, lh: 30 });
    },
    () => {
      let y = 200;
      line(['At 50 Dread:', K(solo, 'madness'), P('madness'), 'Madness (or Heavy + Eldritch).'], 430, y); y += 46;
      para(ctx, 'If it lands, your foe\'s directions turn 90°, 180° or 270° for 10 seconds. A compass shows which way is which.', 430, y + 20, 780, { font: FONT(21, 500), color: PAL.dim, lh: 28 }); y += 86;
      line(['Maddened? Snap Out:', K(solo, 'snap'), P('snap'), '(your own key).'], 430, y); y += 46;
      para(ctx, 'It costs 20% of your health, but never knocks you out, and your controls come back at once.', 430, y + 20, 780, { font: FONT(21, 500), color: PAL.dim, lh: 28 }); y += 86;
      line(['At 100 Dread:', { dir: [0, 1] }, { dir: [1, 1] }, { dir: [1, 0] }, '+', K(solo, 'madness'), P('madness'), 'Horror.'], 430, y); y += 46;
      para(ctx, 'A devastating blow. If it finishes the round, it plays the god\'s Horror: a reality-melting finishing sequence.', 430, y + 20, 780, { font: FONT(21, 500), color: PAL.dim, lh: 28 });
    },
  ];
  const back = () => { audio.play('menu-back'); o.back ? o.back() : app.pop(); };
  return {
    name: 'howto',
    update() {
      t++;
      for (const e of nav.events) {
        if (e.a === 'left' || e.a === 'tabL') { if (page > 0) { page--; audio.play('menu-move'); } }
        else if (e.a === 'right' || e.a === 'tabR') { if (page < 3) { page++; audio.play('menu-move'); } }
        else if (e.a === 'confirm' || e.a === 'space') { if (page < 3) { page++; audio.play('menu-move'); } else { back(); return; } }
        else if (e.a === 'back') { back(); return; }
      }
      const c = nav.mouse.clicked;
      if (c && c.y > 610) { if (c.x < 400 && page > 0) page--; else if (c.x > 880) { if (page < 3) page++; else back(); } }
    },
    render() {
      backdrop(ctx, t);
      text(ctx, 'How to Play', 640, 66, { font: TITLE(52), color: PAL.yellow, align: 'center', stroke: PAL.abyss, lw: 8 });
      text(ctx, `${page + 1}. ${PAGES[page].title}`, 640, 120, { font: FONT(30, 700), align: 'center' });
      clay(ctx, 40, 150, 360, 450, { fill: 'rgba(18,14,34,0.7)', r: 22 });
      const pics = PAGES[page].pics;
      pics.forEach((k, i) => {
        const n = pics.length, ph = 404 / n; // leaves room for the name under them
        const y = 160 + ph * (i + 1) - 6;
        if (k === 'idle') drawIdle(ctx, 'cthulhu', t, 220, y, Math.min(1, (ph - 10) / 210));
        else { const b = strikeBox('cthulhu', k); if (b) drawStrike(ctx, 'cthulhu', k, 220 - (b.w / 2 + b.ox) * Math.min(1, (ph - 10) / b.h), y, Math.min(1, (ph - 10) / b.h)); }
      });
      text(ctx, 'Cthulhu', 220, 590, { font: FONT(15, 600), color: PAL.grey, align: 'center' });
      body[page]();
      // page dots
      for (let i = 0; i < 4; i++) { ctx.fillStyle = i === page ? PAL.yellow : 'rgba(239,227,200,0.3)'; ctx.beginPath(); ctx.arc(610 + i * 20, 630, 6, 0, 7); ctx.fill(); }
      prompts(ctx, [[[nav.glyph('left'), nav.glyph('right')], 'Page'], [nav.glyph('confirm'), page < 3 ? 'Next' : 'Done'], [nav.glyph('back'), 'Back']], 640, FOOT, { h: 24 });
    },
    buttons: () => [{ label: 'Previous', x: 0, y: 610, w: 400, h: 110 }, { label: page < 3 ? 'Next' : 'Done', x: 880, y: 610, w: 400, h: 110 }],
    sub: () => page,
  };
}

// ── Credits ──
export function creditsScreen(app, o = {}) {
  const { ctx, nav, audio } = app;
  let t = 0;
  const open = (u) => { try { window.open(u, '_blank', 'noopener'); } catch {} };
  const items = [
    { id: 'gamegen', label: 'gamegen', pick: () => open('https://github.com/zeveck/gamegen') },
    { id: 'claygen', label: 'claygen', pick: () => open('https://github.com/zeveck/claygen') },
    { id: 'back', label: 'Back', pick: () => { audio.play('menu-back'); o.back ? o.back() : app.pop(); } },
  ];
  // the two links sit inside the "Made with" line; Back below
  const menu = createMenu(items, { x: 640, y: 0, w: 10, h: 10 });
  const rects = [null, null, [540, 626, 200, 48]];
  menu.rect = (i) => rects[i] || [0, 0, 0, 0];
  menu.focus = 0;
  menu.onMove = () => audio.play('menu-move');
  return {
    name: 'credits',
    update() {
      t++;
      for (const e of nav.events) { if (e.a === 'left') menu.move(-1); if (e.a === 'right') menu.move(1); }
      const pick = menu.update({ ...nav, events: nav.events.filter((e) => e.a !== 'left' && e.a !== 'right') });
      if (pick === 'back') { audio.play('menu-back'); o.back ? o.back() : app.pop(); }
      else if (pick) { audio.play('menu-confirm'); pick.pick(); }
    },
    render() {
      backdrop(ctx, t);
      logo(ctx, 640, 120, 70, t);
      text(ctx, 'A claymation-style cosmic-horror fighting game', 640, 170, { font: FONT(22, 500), color: PAL.dim, align: 'center' });
      let y = 230;
      text(ctx, 'Idea', 640, y, { font: FONT(18, 600), color: PAL.grey, align: 'center' });
      text(ctx, 'Rich Conlan', 640, y + 34, { font: FONT(30, 700), color: PAL.yellow, align: 'center' });
      y += 92;
      // "Made with gamegen and claygen": the names are links in the line
      ctx.font = FONT(28, 600);
      const parts = ['Made with ', 'gamegen', ' and ', 'claygen'];
      const ws = parts.map((p) => ctx.measureText(p).width);
      const GAP = 10; // room for the focus box round a link
      let x = 640 - (ws.reduce((a, b) => a + b, 0) + GAP * 3) / 2;
      parts.forEach((p, i) => {
        const link = i === 1 || i === 3;
        const idx = i === 1 ? 0 : 1;
        const f = link && menu.focus === idx;
        if (link) {
          rects[idx] = [x - 6, y - 30, ws[i] + 12, 42];
          if (f) { ctx.fillStyle = 'rgba(95,70,150,0.95)'; ctx.fillRect(x - 6, y - 30, ws[i] + 12, 42); ctx.strokeStyle = PAL.yellow; ctx.lineWidth = 3; ctx.strokeRect(x - 6, y - 30, ws[i] + 12, 42); }
        }
        text(ctx, p, x, y, { font: FONT(28, 600), color: link ? '#9fd6ff' : PAL.bone });
        if (link) { ctx.fillStyle = '#9fd6ff'; ctx.fillRect(x, y + 5, ws[i], 2); }
        x += ws[i] + GAP;
      });
      y += 56;
      const lines = [
        ['Clay puppets, props and portraits', 'claygen'],
        ['Stages, story pages and Horror backdrops', 'nanogen (Gemini)'],
        ['Concept pictures, glows and the sigil', 'imagegen2 (OpenAI)'],
        ['Music, sounds, announcer and narration', 'audiogen (ElevenLabs)'],
        ['Fonts', 'Grenze Gotisch and Fredoka (SIL Open Font License)'],
        ['Bug reports', 'gh-feedback (MIT)'],
      ];
      for (const [a, b] of lines) {
        text(ctx, a, 620, y, { font: FONT(19, 500), color: PAL.dim, align: 'right' });
        text(ctx, b, 650, y, { font: FONT(19, 600), color: PAL.bone });
        y += 32;
      }
      text(ctx, 'After the stories of H. P. Lovecraft and Robert W. Chambers (public domain).', 640, y + 14, { font: FONT(17, 500), color: PAL.grey, align: 'center' });
      const [bx, by, bw, bh] = rects[2];
      const f = menu.focus === 2;
      clay(ctx, bx, by, bw, bh, { fill: f ? 'rgba(95,70,150,0.97)' : 'rgba(42,35,80,0.9)', edge: f ? PAL.yellow : 'rgba(14,10,26,0.9)', r: 16, lw: f ? 4 : 3 });
      text(ctx, 'Back', bx + bw / 2, by + 32, { font: FONT(24, 600), align: 'center' });
      prompts(ctx, [[nav.glyph('confirm'), menu.focus < 2 ? 'Open link' : 'Back'], [nav.glyph('back'), 'Back']], 640, FOOT, { h: 24 });
    },
    buttons: () => menu.buttons(),
    sub: () => items[menu.focus].id,
  };
}

// ── Gallery ──
export function galleryScreen(app, o = {}) {
  const { ctx, nav, audio, save, input } = app;
  let t = 0, tab = 0;
  const TABS = ['Endings', 'Story cards', 'Move lists'];
  const endItems = ORDER.map((g) => ({ id: g, label: godInfo(g).name }));
  const storyItems = [
    { id: 'prologue', label: 'Prologue' },
    ...ORDER.map((g) => ({ id: 'rival-' + g, label: `${godInfo(g).name}: the rival` })),
    { id: 'whispers', label: 'Nyarlathotep\'s whispers' },
  ];
  const moveItems = ORDER.map((g) => ({ id: g, label: godInfo(g).name }));
  const menus = [
    createMenu(endItems, { x: 640, y: 170, w: 360, h: 140, gap: 18, cols: 3, colGap: 18, font: 20 }),
    createMenu(storyItems, { x: 640, y: 170, w: 360, h: 52, gap: 10, cols: 3, colGap: 18, font: 20 }),
    createMenu(moveItems, { x: 640, y: 170, w: 360, h: 140, gap: 18, cols: 3, colGap: 18, font: 20 }),
  ];
  for (const m of menus) m.onMove = () => audio.play('menu-move');
  const seen = (g) => !!save.data.endings[g];
  function openEnding(g) {
    const s = TEXT.gods[g];
    app.push(cardsScreen(app, { name: 'gallery>card', cards: [{ kind: 'ending', art: s.endingArt, lines: s.ending, narration: s.endingNarration, title: s.name }], done: () => app.pop(), music: 'story' }));
  }
  function openStory(id) {
    let cards;
    if (id === 'prologue') cards = TEXT.prologue.map((p) => ({ kind: 'page', art: p.art, text: p.text, narration: p.narration }));
    else if (id === 'whispers') cards = TEXT.interludes.map((w, i) => ({ kind: 'interlude', stage: ['rlyeh', 'library', 'innsmouth', 'woods', 'yuggoth', 'church', 'gate', 'carcosa', 'mountains'][i % 9], text: w }));
    else { const g = id.slice(6), s = TEXT.gods[g]; cards = [{ kind: 'rival', a: g, b: s.rival, stage: godInfo(s.rival).stage, title: `${s.name} vs ${godInfo(s.rival).name}`, lines: s.rivalExchange }]; }
    app.push(cardsScreen(app, { name: 'gallery>card', cards, done: () => app.pop(), music: 'story' }));
  }
  let moves = null;
  app.music('story');
  return {
    name: 'gallery',
    resumeTop() { app.music('story'); },
    update() {
      t++;
      if (moves) { if (moves.update(nav) === 'back') { moves = null; audio.play('menu-back'); } return; }
      for (const e of nav.events) {
        if (e.a === 'tabL') { tab = (tab + 2) % 3; audio.play('menu-move'); }
        if (e.a === 'tabR') { tab = (tab + 1) % 3; audio.play('menu-move'); }
      }
      const c = nav.mouse.clicked;
      if (c) TABS.forEach((_, i) => { const x = 640 - 3 * 125 + i * 250; if (c.x >= x && c.x <= x + 240 && c.y >= 84 && c.y <= 128) tab = i; });
      const pick = menus[tab].update(nav);
      if (pick === 'back') { audio.play('menu-back'); o.back ? o.back() : app.pop(); return; }
      if (!pick) return;
      if (tab === 0) { if (seen(pick.id)) { audio.play('menu-confirm'); openEnding(pick.id); } else audio.play('menu-back'); }
      if (tab === 1) { audio.play('menu-confirm'); openStory(pick.id); }
      if (tab === 2) {
        if (!save.isUnlocked(pick.id) || !app.available(pick.id)) { audio.play('menu-back'); return; }
        audio.play('menu-confirm');
        moves = createMoveListView({ sides: () => [{ god: pick.id, who: godInfo(pick.id).epithet, angle: 0, dev: 'kb:solo' }] });
      }
    },
    render() {
      backdrop(ctx, t);
      text(ctx, 'Gallery', 640, 66, { font: TITLE(56), color: PAL.yellow, align: 'center', stroke: PAL.abyss, lw: 8 });
      TABS.forEach((l, i) => {
        const x = 640 - 3 * 125 + i * 250, on = i === tab;
        clay(ctx, x, 84, 240, 44, { fill: on ? 'rgba(95,70,150,0.97)' : 'rgba(42,35,80,0.85)', edge: on ? PAL.yellow : 'rgba(14,10,26,0.9)', r: 14, lw: 3 });
        text(ctx, l, x + 120, 114, { font: FONT(20, 600), align: 'center', color: on ? '#fff4d0' : PAL.bone });
      });
      const m = menus[tab];
      if (tab === 1) m.draw(ctx);
      else ORDER.forEach((g, i) => {
        const [x, y, w, h] = m.rect(i);
        const f = i === m.focus;
        const open = tab === 0 ? seen(g) : save.isUnlocked(g) && app.available(g);
        clay(ctx, x, y, w, h, { fill: 'rgba(42,35,80,0.9)', edge: f ? PAL.yellow : 'rgba(14,10,26,0.9)', lw: f ? 4 : 3, r: 16, glow: f ? 'rgba(224,192,64,0.45)' : null });
        ctx.save(); ctx.beginPath(); ctx.rect(x + 4, y + 4, w - 8, h - 8); ctx.clip();
        if (tab === 0 && open) { cover(ctx, TEXT.gods[g].endingArt, x + 4, y + 4, w - 8, h - 8, 0.85); }
        else if (open) contain(ctx, portraitUrl(g), x + w - h - 10, y + 2, h + 6, h + 6);
        else { ctx.globalAlpha = 0.3; contain(ctx, 'assets/ui/logo-mark.webp', x + w - h, y + 6, h - 12, h - 12); ctx.globalAlpha = 1; }
        ctx.restore();
        text(ctx, open ? godInfo(g).name : '???', x + 18, y + h - 20, { font: FONT(22, 700), color: f ? PAL.yellow : PAL.bone, stroke: PAL.abyss, lw: 5, maxW: w - 30 });
        if (!open) text(ctx, tab === 0 ? 'Not seen yet' : app.available(g) ? 'Sealed' : 'Coming soon', x + 18, y + 34, { font: FONT(16, 500), color: PAL.grey });
      });
      prompts(ctx, [[nav.glyph('confirm'), 'Open'], [[nav.glyph('tabL'), nav.glyph('tabR')], 'Tabs'], [nav.glyph('back'), 'Back']], 640, FOOT, { h: 24 });
      if (moves) moves.draw(ctx, input, nav);
    },
    buttons: () => (moves ? moves.buttons() : menus[tab].buttons()),
    sub: () => ({ tab: TABS[tab], moves: !!moves }),
  };
}
