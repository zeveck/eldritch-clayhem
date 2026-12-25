// screens/front.js: the title, the main menu, and a generic choice screen
// (difficulty, CPU level, Versus kind, "How to Play first?", Continue…).

import { PAL, FONT, TITLE, backdrop, cover, logo, text, para, prompts, shade, clay, img, FOOT } from '../ui/kit.js';
import { createMenu } from '../ui/menu.js';

const TITLE_ART = ['assets/ui/title.webp', 'assets/ui/title.jpg', 'assets/bg/stage-rlyeh.jpg'];
export function titleArt() {
  for (const u of TITLE_ART) { const e = img(u); if (e.ok) return u; if (!e.failed) return null; }
  return null;
}
function drawTitleArt(ctx, t) {
  const u = titleArt();
  if (!u || !cover(ctx, u, 0, 0, 1280, 720)) backdrop(ctx, t);
}

export function titleScreen(app) {
  const { ctx, nav } = app;
  let t = 0, leaving = false;
  const invited = app.online?.invited() || null; // a link with ?room=
  // Touch alone: not a Windows computer (some browsers there claim touch and no mouse), no mouse, no controller, and not opened by an arcade page that was using a key or a controller (its frame's name says so).
  const touchScreen = navigator.maxTouchPoints > 0 && !/Windows NT/.test(navigator.userAgent) && !matchMedia('(any-pointer: fine)').matches && !/^arcade:(gamepad|keyboard|mouse)$/.test(window.name);
  const isTouchOnly = () => touchScreen && !nav.padIndexes().length;
  app.music('title');
  return {
    name: 'title',
    update() {
      t++;
      if (t < 20 || leaving) return;
      const go = nav.events.some((e) => e.a === 'any' && !(e.code && /^(Escape|KeyM|F\d+)$/.test(e.code))) || nav.mouse.clicked;
      if (go) { leaving = true; app.audio.unlock(); app.audio.play('menu-confirm'); if (invited && !isTouchOnly()) app.online.joinInvited(); else app.go(app.screens.menu()); }
    },
    render() {
      drawTitleArt(ctx, t);
      const g = ctx.createLinearGradient(0, 0, 0, 720);
      g.addColorStop(0, 'rgba(10,7,20,0.55)'); g.addColorStop(0.45, 'rgba(10,7,20,0.05)'); g.addColorStop(1, 'rgba(10,7,20,0.75)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 720);
      logo(ctx, 640, 170, 118, t);
      text(ctx, 'The stars are right. The gods are clay.', 640, 232, { font: FONT(26, 500), color: PAL.bone, align: 'center', stroke: 'rgba(10,7,20,0.85)', lw: 6 });
      if (Math.floor(t / 40) % 2 === 0 || t < 40 || invited) {
        const seenPad = nav.padIndexes().length > 0;
        if (invited && !isTouchOnly()) text(ctx, `Your friend is waiting! Press any ${seenPad ? 'button' : 'key'} to join.`, 640, 640, { font: FONT(34, 700), color: PAL.yellow, align: 'center', stroke: 'rgba(10,7,20,0.9)', lw: 7 });
        else        text(ctx, seenPad ? 'Press any button' : 'Press any key  ·  Press any button', 640, 640, { font: FONT(32, 600), color: PAL.yellow, align: 'center', stroke: 'rgba(10,7,20,0.9)', lw: 7 });
      }
      if (isTouchOnly() && invited) text(ctx, `Your friend is waiting! Open this link on a computer, or type ${invited} there.`, 640, 590, { font: FONT(26, 600), color: PAL.bone, align: 'center', stroke: 'rgba(10,7,20,0.9)', lw: 6 });
      if (isTouchOnly()) text(ctx, 'Plug in a controller or keyboard to fight', 640, 686, { font: FONT(20, 500), align: 'center', stroke: 'rgba(10,7,20,0.9)', lw: 5 });
    },
    buttons: () => [{ label: 'Press any key', x: 0, y: 0, w: 1280, h: 720 }],
  };
}

const HINTS = {
  story: 'The Stars Are Right: seven fights, a rival, the Gate, and an ending for every god.',
  ladder: 'Seven fights against the CPU, climbing to your rival and the boss. No story cards.',
  versus: 'Fight a friend, on this computer or online, or one match against the CPU.',
  training: 'Practise against a dummy: record it, block, refill, frame data and hitboxes.',
  gallery: 'Endings you have seen, the story cards, and every god\'s moves.',
  controls: 'Change the keys and controller buttons for each player.',
  settings: 'Volumes, rounds, timer, screen effects, fullscreen and more.',
  howto: 'Four short pages: moving, attacks, specials and Dread, Madness and Horror.',
  credits: 'Who made this, and with what.',
  update: 'A new version is ready. Restart to get it.',
};

export function menuScreen(app) {
  const { ctx, nav, audio } = app;
  let t = 0;
  app.music('title');
  app.soloDevices();
  const items = [
    { id: 'story', label: 'Story' }, { id: 'ladder', label: 'Arcade Ladder' }, { id: 'versus', label: 'Versus' }, { id: 'training', label: 'Training' },
    { id: 'gallery', label: 'Gallery' }, { id: 'controls', label: 'Controls' }, { id: 'settings', label: 'Settings' }, { id: 'howto', label: 'How to Play' }, { id: 'credits', label: 'Credits' },
    { id: 'update', label: 'Update ready: Restart', hidden: true },
  ];
  const menu = createMenu(items, { x: 60, y: 188, w: 360, h: 44, gap: 7, align: 'left', font: 25 });
  menu.focus = app.lastMenuFocus ?? 0;
  const guard = app.menuGuard || 0; // after an ending: a moment before presses count
  app.menuGuard = 0;
  menu.onMove = () => audio.play('menu-move');
  return {
    name: 'menu',
    update() {
      t++;
      items[9].hidden = !window.gamePwa?.ready;
      if (t <= guard) return;
      const pick = menu.update(nav);
      if (pick === 'back') { audio.play('menu-back'); app.go(app.screens.title()); return; }
      if (!pick) return;
      app.lastMenuFocus = menu.focus;
      audio.play('menu-confirm');
      const id = pick.id;
      if (id === 'update') { window.gamePwa?.restart?.(() => app.save.write()); return; }
      if (['story', 'ladder', 'versus', 'training'].includes(id)) app.modes[id]();
      else app.go(app.screens[id]({ back: () => app.toMenu() }));
    },
    render() {
      const u = titleArt();
      if (!u || !cover(ctx, u, 0, 0, 1280, 720)) backdrop(ctx, t);
      const g = ctx.createLinearGradient(0, 0, 760, 0);
      g.addColorStop(0, 'rgba(10,7,20,0.88)'); g.addColorStop(0.6, 'rgba(10,7,20,0.55)'); g.addColorStop(1, 'rgba(10,7,20,0.0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 720);
      logo(ctx, 330, 130, 76, t);
      menu.draw(ctx);
      const it = items[menu.focus];
      clay(ctx, 460, 600, 760, 70, { fill: 'rgba(18,14,34,0.82)', r: 18, lw: 3 });
      para(ctx, HINTS[it.id] || '', 486, 642, 710, { font: FONT(21, 500), lh: 26 });
      prompts(ctx, [[nav.glyph('confirm'), 'Select'], [nav.glyph('back'), 'Title']], 240, FOOT, { h: 24 });
    },
    buttons: () => menu.buttons(),
    sub: () => items[menu.focus].id,
  };
}

// A titled list of choices over a darkened picture.
// o: { title, subtitle?, art?, items: [{ label, hint?, pick() }], back?(), focus?, name?,
//   online? (Medium isn't Back), hold? (every choice, and Back, takes a hold: ui/hold.js) }
export function choiceScreen(app, o) {
  const { ctx, nav, audio } = app;
  let t = 0;
  const n = o.items.length;
  const h = n > 6 ? 48 : 56;
  const menu = createMenu(o.items.map((it, i) => ({ ...it, id: i, hold: !!o.hold })), { x: 640, y: o.subtitle ? 300 : 260, w: 520, h, gap: 10, font: 28, escape: o.hold ? n - 1 : null });
  menu.focus = o.focus ?? 0;
  menu.onMove = () => audio.play('menu-move');
  if (o.music) app.music(o.music);
  return {
    name: o.name || 'choice', online: !!o.online,
    update() {
      t++;
      const pick = menu.update(nav);
      if (pick === 'back') { if (o.back) { audio.play('menu-back'); o.back(); } return; }
      if (pick) { audio.play('menu-confirm'); pick.pick(); }
    },
    render() {
      backdrop(ctx, t, o.art);
      shade(ctx, o.art ? 0.6 : 0.2);
      text(ctx, o.title, 640, 150, { font: TITLE(72), color: PAL.yellow, align: 'center', stroke: PAL.abyss, lw: 9 });
      if (o.subtitle) para(ctx, o.subtitle, 290, 215, 700, { font: FONT(24, 500), lh: 30, align: 'center', stroke: 'rgba(10,7,20,0.8)' });
      menu.draw(ctx);
      const hint = o.items[menu.focus]?.hint;
      if (hint) para(ctx, hint, 290, menu.rect(n - 1)[1] + h + 50, 700, { font: FONT(21, 500), color: PAL.dim, lh: 28, align: 'center', stroke: 'rgba(10,7,20,0.8)' });
      prompts(ctx, o.hold ? menu.prompts(nav) : [[nav.glyph('confirm'), 'Select'], ...(o.back ? [[nav.glyph('back'), 'Back']] : [])], 640, FOOT, { h: 24 });
    },
    buttons: () => menu.buttons(),
    sub: () => o.title,
  };
}
