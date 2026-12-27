// main.js: boots Eldritch Clayhem: canvases and the warp pass, input
// (keyboard presets + pads), menu navigation, audio, saves, the fixed-step
// loop, a stack of screens with a clay-wipe between them, and the
// window.__game debug hook.
// Dev shortcut: ?dev=fight&g1=cthulhu&g2=shoggoth&p2=cpu|laptop|numpad|pad&level=1..8&p1level=..&boxes=1&seed=n&rounds=1|3|5&timer=60|99|0
// (the engine's bare fight screen, screens/fight.js).

import '../pwa.js';
import { createLoop } from './loop.js';
import { createInput } from './input.js';
import { defaultPadSource } from './pad.js';
import { createAudio } from './audio.js';
import { createPost } from './fx/post.js';
import { createFightScreen } from './screens/fight.js';
import { createMatch, step as simStep, hash as simHash, madden, forceFinish, poseIndex, pose } from '../rules/sim.js';
import { gods as rosterGods } from '../rules/roster.js';
import { B } from '../rules/consts.js';
import { save } from './save.js';
import { createNav } from './ui/nav.js';
import { img } from './ui/kit.js';
import { ORDER } from './data/gods.js';
import { loadPreview } from './ui/preview.js';
import { heldSprites } from './render/sprites.js';
import { createScreens } from './screens/index.js';
import { createModes } from './modes.js';
import { createOnline } from './online.js';

const q = new URLSearchParams(location.search);
const scene = document.getElementById('scene');
const ctx = scene.getContext('2d');
const post = createPost(scene, document.getElementById('warp'));
const audio = createAudio();
let nextSeed = q.has('seed') ? +q.get('seed') : (Date.now() & 0xffff);

const stack = [];
const top = () => stack[stack.length - 1];

const input = createInput({
  padSource: () => (window.__game?.padSource || defaultPadSource)(),
  onSystem: (action, player) => { if (!window.gameReport?.isOpen?.()) top()?.system?.(action, player); },
});
const nav = createNav({ input, canvas: scene, padSource: defaultPadSource });

// ── the title screen's links (publish.md): HTML anchors over the canvas, shown on
// the title only. A click or tap opens the link and never counts as "press any key".
const links = document.getElementById('title-links');
function placeLinks() {
  if (!links) return;
  const r = post.rect();
  Object.assign(links.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px` });
  links.style.setProperty('--k', String(r.w / 1280));
  links.style.setProperty('--ox', `${r.x}px`);
  links.style.setProperty('--oy', `${Math.max(0, innerHeight - r.y - r.h)}px`);
}
addEventListener('resize', placeLinks);
addEventListener('orientationchange', placeLinks);
placeLinks();
for (const a of links ? links.querySelectorAll('a') : []) {
  for (const t of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend']) a.addEventListener(t, (e) => e.stopPropagation());
  a.addEventListener('click', (e) => { e.stopPropagation(); setTimeout(() => scene.focus(), 0); });
  a.addEventListener('keydown', (e) => { if (e.code === 'Enter' || e.code === 'NumpadEnter') e.stopPropagation(); });
}
function showLinks(on) { if (links && links.hidden === on) links.hidden = !on; }

// ── settings that act on the systems ──
function applySettings() {
  const st = save.settings;
  audio.setVolume('music', st.music); audio.setVolume('sfx', st.sfx); audio.setVolume('voice', st.voice);
}
applySettings();

// ── the frame log (web-target.md): one entry per change of what was drawn ──
const frameLog = [];
function logFrame(name) {
  const last = frameLog[frameLog.length - 1];
  if (last && last[0] === name) last[1]++;
  else { frameLog.push([name, 1]); if (frameLog.length > 200) frameLog.shift(); }
}

// ── clay wipe between screens: the old frame, eaten away by lumpy thumb-smudges on twos ──
const wipe = { canvas: document.createElement('canvas'), t: 0, len: 22 };
wipe.canvas.width = 1280; wipe.canvas.height = 720;
const wctx = wipe.canvas.getContext('2d');
const BLOBS = Array.from({ length: 34 }, (_, i) => ({ x: (i * 431) % 1280, y: (i * 277) % 720, d: (i * 7) % 10 }));
function startWipe() {
  wctx.globalCompositeOperation = 'source-over';
  wctx.drawImage(scene, 0, 0);
  wipe.t = 1;
  audio.play('clay-wipe');
}
function drawWipe() {
  if (!wipe.t) return;
  const k = Math.floor(wipe.t / 2) * 2 / wipe.len;
  wctx.globalCompositeOperation = 'destination-out';
  for (const b of BLOBS) {
    const r = Math.max(0, (k * 1.6 - b.d / 18)) * 260;
    if (r > 0) { wctx.beginPath(); wctx.ellipse(b.x, b.y, r, r * 0.8, b.d, 0, Math.PI * 2); wctx.fill(); }
  }
  ctx.drawImage(wipe.canvas, 0, 0);
  if (++wipe.t > wipe.len) wipe.t = 0;
}

// ── app: what every screen gets ──
let wantMusic = '';
const app = {
  ctx, input, nav, audio, save, post, q,
  t: 0,
  get top() { return top(); },
  go(screen, { wipe: w = true } = {}) {
    if (w && stack.length) startWipe();
    while (stack.length) stack.pop().leave?.();
    stack.push(screen);
    screen.enter?.();
    nav.update(); // drop presses that opened this screen
    return screen;
  },
  push(screen) { stack.push(screen); screen.enter?.(); return screen; },
  pop() {
    if (stack.length <= 1) { const s = top(); app.toMenu(); return s; } // never leave the stack empty
    const s = stack.pop(); s?.leave?.(); top()?.resumeTop?.(); return s;
  },
  music(name) { wantMusic = name || ''; },
  applySettings,
  toMenu() { app.go(app.screens.menu()); },
  // Gods whose fight code and sprites are in ("coming soon" otherwise).
  available(god) { return rosterGods().includes(god) && !!sprite[god]; },
  // One player against the CPU: P1 on the device chosen in Devices (this
  // session), while it is still plugged in; else the whole keyboard.
  p1Device: 'kb:solo',
  soloDevices() {
    let d = app.p1Device || 'kb:solo';
    if (d.startsWith('pad:') && !nav.padIndexes().includes(+d.slice(4))) d = 'kb:solo';
    input.setDevice(0, d); input.setDevice(1, 'cpu');
  },
  seed() { return (nextSeed = (Math.imul(nextSeed, 1664525) + 1013904223) >>> 0); },
};
// Which gods have sprites (an atlas json that loads).
const sprite = {};
// Only gods the fight code knows are probed (no 404s for ones still on the way).
const inRoster = ORDER.filter((g) => rosterGods().includes(g));
// (HEAD is cheap online; offline the service worker's cache only answers GET, so fall back to it.)
const probe = (u) => (navigator.onLine === false ? fetch(u) : fetch(u, { method: 'HEAD' }).then((r) => (r.ok ? r : fetch(u))).catch(() => fetch(u)));
Promise.all(inRoster.map((g) => probe(`assets/sprites/${g}/${g}.atlas.json`).then((r) => { sprite[g] = r.ok; }).catch(() => { sprite[g] = false; })))
  .then(() => { app.spritesKnown = true; });
// Previews and portraits wait until the title's own art is in (below), so on a
// slow connection they don't hold up the first picture.
function preloadMenus() {
  for (const g of inRoster) loadPreview(g);
  for (const g of ORDER) img(`assets/ui/portrait-${g}.png`);
}

app.screens = createScreens(app);
app.modes = createModes(app);
app.online = createOnline(app);

// ── loop ──
const loop = createLoop({
  update() {
    app.t++;
    holdReports();
    nav.escapeOnly = !!top().online;
    nav.update();
    if (audio.ready && wantMusic !== audio.state().music) audio.music(wantMusic);
    app.online.update();
    top().update();
  },
  render() {
    const s = top();
    s.render();
    const eff = save.settings.effects;
    let u = s.warp ? s.warp(eff !== 'full') || {} : {};
    if (eff === 'off') u = { vignette: Math.min(u.vignette || 0, 0.5), tint: u.tint };
    // A screen with an overlay (the fight: HUD, training panels, menus) has
    // only its world warped: the warp is baked back, then the overlay drawn.
    post.apply(u, s.state?.frame || app.t, ctx, { bake: !!s.renderOver });
    s.renderOver?.();
    drawWipe();
    showLinks(s.name === 'title' && !window.gameReport?.isOpen?.());
    logFrame(s.frameName ? s.frameName() : s.name);
  },
});

addEventListener('keydown', (e) => {
  if (window.gameReport?.isOpen?.()) return;
  if (e.code === 'KeyM' && !e.ctrlKey && !e.metaKey && !top()?.typing) audio.toggleMute();
  if (e.code === 'F2') { e.preventDefault(); top()?.toggleBoxes?.(); }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && !top()?.online && top()?.state && !top().paused) top().system?.('pause', 0);
});
addEventListener('blur', () => { if (top()?.state && !top().paused && top().name === 'battle') top().system?.('pause', 0); });

// The dev fight screen (engine), kept as it was.
function devFightOpts(o = {}) {
  const p2 = o.p2dev ?? q.get('p2') ?? 'cpu';
  const level = +(o.level ?? q.get('level') ?? 4);
  const p1level = o.p1level ?? q.get('p1level');
  input.setDevice(0, p2 === 'laptop' || p2 === 'numpad' ? 'kb:left' : 'kb:solo');
  input.setDevice(1, p2 === 'cpu' ? 'cpu' : p2 === 'pad' ? 'pad:0' : `kb:${p2}`);
  return {
    boxes: q.get('boxes') === '1',
    match: {
      p1: o.p1 || q.get('g1') || 'cthulhu', p2: o.p2 || q.get('g2') || 'shoggoth',
      seed: o.seed ?? nextSeed,
      rounds: +(o.rounds ?? q.get('rounds') ?? 3), timer: +(o.timer ?? q.get('timer') ?? 99),
      mode: p2 === 'cpu' ? 'cpu' : 'versus', humanSide: 0,
      hp: o.hp, dread: o.dread,
      ai: [p1level ? { level: +p1level } : null, p2 === 'cpu' ? { level } : null],
      skipIntro: !!o.skipIntro,
    },
  };
}
function devFight(o) { const sc = createFightScreen({ ctx, input, nav, audio, opts: devFightOpts(o) }); return app.go(sc, { wipe: false }); }

// Start once the fonts are in (so the title never jumps from a stand-in font).
const fontsReady = Promise.race([
  Promise.all(['700 40px "Grenze Gotisch"', '600 20px Fredoka', '500 20px Fredoka', '700 20px Fredoka'].map((f) => document.fonts?.load?.(f))),
  new Promise((r) => setTimeout(r, 2500)),
]);
// The title scene and the logo mark load first; the title waits for both (up to
// 20 s on a very slow line), so it appears once, whole, and nothing pops in.
const imgDone = (u) => new Promise((r) => { const e = img(u); if (e.ok || e.failed) r(); else { e.im.addEventListener('load', r); e.im.addEventListener('error', r); } });
const titleArtReady = Promise.race([
  Promise.all([imgDone('assets/ui/logo-mark.webp'), new Promise((r) => { const e = img('assets/ui/title.webp'); e.im.addEventListener('load', r); e.im.addEventListener('error', () => { const j = img('assets/ui/title.jpg'); j.im.addEventListener('load', r); j.im.addEventListener('error', () => { const k = img('assets/bg/stage-rlyeh.jpg'); k.im.addEventListener('load', r); k.im.addEventListener('error', r); }); }); })]),
  new Promise((r) => setTimeout(r, 20000)),
]);
titleArtReady.then(() => { preloadMenus(); audio.warm(); }); // the menu sounds decode before the first key, so the title's confirm is heard
Promise.all([fontsReady, titleArtReady, document.fonts?.ready]).then(() => {
  if (q.get('dev') === 'fight') devFight({});
  else if (!app.online.resume()) app.go(app.screens.title(), { wipe: false }); // (a reload in an online room goes back to it)
  loop.start();
  scene.focus();
  document.getElementById('boot')?.remove();
});

// "Report a bug" (feedback.md). Holding Create opens it too (vendor/report.js, while the form has `gamepad`),
// except in a running Training fight, where holding it records the dummy (screens/battle.js).
const form = document.getElementById('report');
function holdReports() {
  const s = top(), records = !!s?.training && !s.paused;
  if (form && form.hasAttribute('gamepad') === records) form.toggleAttribute('gamepad', !records);
}
window.gameReport?.setup({
  game: 'Eldritch Clayhem', key: 'ecl', visibility: 'on',
  state: () => window.__game.state(),
  pause: () => { const s = top(); if (!s?.online && s?.state && !s.paused) s.system?.('pause', 0); holdReports(); },
  grab: () => new Promise((r) => scene.toBlob(r, 'image/png')),
  releaseAll: () => { nav.clearHeld(); input.endFrame(); },
});
// The desktop-only notice for touch-only devices (web-target.md).
const invitedTo = app.online.invited(); // a link to a friend's room: the notice says where to open it, each time
window.otherDevices?.show?.({
  kind: 'desktop-only', key: invitedTo ? `ecl-room-${invitedTo}` : 'ecl',
  heading: invitedTo ? 'Your friend is waiting!' : 'Made for a computer',
  text: invitedTo ? `Open this link on a computer, or type ${invitedTo} there. The fights need a keyboard or a controller.` : 'Eldritch Clayhem is a fighting game for a keyboard or controllers. With touch alone you can look around the menus, but the fights can\'t be played.',
  main: 'Send link to yourself', quiet: 'Look around anyway',
  copied: 'Link copied — open it on your computer', shared: 'Link sent — open it on your computer',
  onClose: () => audio.unlock(),
});
// Register the offline worker once the title is up (web-target.md).
setTimeout(() => window.gamePwa?.registerWorker?.(), 4000);

// ── debug hook ──
const fighterView = (f, s, i) => ({
  god: f.god, hp: f.hp, maxHp: f.maxHp, dread: Math.floor(f.dread / 100), x: Math.round(f.x / 256), y: Math.round(f.y / 256),
  facing: f.facing, action: f.act, move: f.mv ? f.mv.id : null, moveFrame: f.mv ? f.mv.t : null,
  poseIndex: poseIndex(f), clip: pose(f).clip, maddened: f.mad ? f.mad.angle : 0, madnessFrames: f.mad ? f.mad.t : 0,
  combo: f.combo, input: s.ai[i] ? 'cpu' : input.players[i].device, cpuLevel: s.ai[i]?.level ?? null,
});

window.__game = {
  B,
  padSource: defaultPadSource,
  state() {
    const sc = top();
    const s = sc.state;
    const last = nav.last;
    const base = {
      screen: sc.name, stack: stack.map((x) => x.name), paused: !!sc.paused, pause: sc.pauseState || null,
      input: last.kind === 'pad' ? 'gamepad' : 'keyboard', controller: last.kind === 'pad' ? (nav.padIds().find((p) => p.index === last.index)?.id || '') : '',
      devices: input.players.map((p) => p.device), run: app.modes.run(), sub: sc.sub?.() ?? null,
    };
    if (!s) return base;
    return {
      ...base, mode: s.cfg.mode, frame: s.frame,
      round: s.round.n, roundPhase: s.round.phase, wins: s.round.wins.slice(), timer: s.round.timer < 0 ? Infinity : Math.ceil(s.round.timer / 60),
      suddenDeath: s.round.sudden, match: { ...s.match }, horror: s.horror ? { t: s.horror.t, caster: s.horror.caster } : null,
      freeze: s.freeze.t, camera: { x: Math.round(s.cam.x / 256), zoom: s.cam.zoom / 1000 },
      fighters: s.f.map((f, i) => fighterView(f, s, i)),
      projectiles: s.ents.length, warp: post.active(), webgl2: post.webgl2,
      training: sc.training ? { dummy: sc.training.dummy, level: sc.training.level, hpRefill: sc.training.hpRefill, dreadRefill: sc.training.dreadRefill, rec: sc.training.rec.length, recPhase: sc.training.recPhase, boxes: !!sc.boxesOn, inputs: sc.training.inputs, data: sc.training.data, selfMad: sc.training.selfMad } : null,
    };
  },
  frames: () => frameLog.slice(),
  held: () => heldSprites(), // fight atlases and looks held now (memory checks)
  audioState: () => audio.state(),
  // Online play: how the connection stands, and (for tests) the match as it is read by the screens.
  online: () => app.online.debug(),
  onlineMatch: () => app.online.debugMatch(),
  dropOnline: () => app.online.drop(), // tests: cuts the connection, as a network would
  buttons: () => (top().buttons ? top().buttons() : []),
  save: () => JSON.parse(JSON.stringify(save.data)),
  available: () => ORDER.filter((g) => app.available(g)),
  // goto(screen, opts): title | menu | select | stage | training | versus | story | ladder | controls | settings | howto | gallery | credits | fight (engine dev screen)
  goto(name, o = {}) {
    if (name === 'fight') return devFight(o);
    const f = app.screens[name] || app.modes[name];
    if (!f) return false;
    const r = f(o);
    if (r && r.update) app.go(r);
    return true;
  },
  setFight(o = {}) {
    if (top().name !== 'fight') devFight({});
    devFight({
      p1: o.p1, p2: o.p2, hp: o.hp, dread: o.dread?.map((d) => d * 100), seed: o.seed,
      rounds: o.rounds, timer: o.timer, level: o.ai?.level ?? o.level, p2dev: o.ai === false ? 'laptop' : o.p2dev, p1level: o.p1level, skipIntro: o.skipIntro,
    });
    return this.state();
  },
  // Story helpers: story(god, fightIndex 0..6, { diff }) jumps into a run at that fight;
  // storyWin() / storyLose() end the current fight as if played; run() is the run's state.
  story: (god, fightIndex = 0, o = {}) => app.modes.storyAt(god, fightIndex, o),
  ladder: (god, fightIndex = 0) => app.modes.ladderAt(god, fightIndex),
  // Straight into a fight: versus(p1, p2, {stage, two, level}) and training(p1, dummy, stage).
  versus: (p1, p2, o = {}) => app.modes.versusAt(p1, p2, o.stage || 'rlyeh', o),
  training: (p1, p2, stage) => app.modes.trainingAt(p1, p2, stage),
  run: () => app.modes.run(),
  storyWin: () => window.__game.winMatch(app.modes.run()?.humanSide ?? 0),
  storyLose: () => window.__game.winMatch(1 - (app.modes.run()?.humanSide ?? 0)),
  // Ends the whole match at once (finishFight ends one round).
  winMatch(winner) {
    const s = top().state; if (!s) return false;
    if (winner !== null && !s.round.sudden) s.round.wins[winner] = Math.max(s.round.wins[winner], Math.floor(s.cfg.rounds / 2));
    top().markForced?.(); forceFinish(s, winner); return true;
  },
  // Testing only: opens the three hidden gods (not reachable from the game's own menus).
  unlockAll() { for (const g of ['nyarlathotep', 'king', 'yogsothoth']) save.unlock(g); return save.data.unlocked.slice(); },
  resetSave() { save.reset(); applySettings(); return true; },
  setMadness(player, angle) {
    const s = top().state; if (!s) return false;
    if (!angle) s.f[player].mad = null; else madden(s, s.f[player], { angles: [angle] });
    return true;
  },
  finishFight(winner, opts = {}) { const s = top().state; if (!s) return false; top().markForced?.(); forceFinish(s, winner, opts); return true; },
  press(player, bits, frames = 1) { input.inject(player, bits, frames); },
  // freeze(true) stops the clock (the picture stays live); step(n) runs n frames (and freezes); freeze(false) / resume() let it run.
  freeze(on = true) { loop.setManual(!!on); return { frozen: loop.manual, frame: top().state?.frame ?? null }; },
  step(n = 1) { loop.setManual(true); loop.stepN(n); return this.state(); },
  resume() { loop.setManual(false); },
  hash: () => (top().state ? simHash(top().state) : null),
  seed(n) { nextSeed = n >>> 0; return nextSeed; },
  skipIntro() { top().skipIntro?.(); },
  inputLog: () => top().log,
  replay(log) {
    const s = createMatch(log.opts);
    for (const [a, b] of log.inputs) simStep(s, a, b);
    return { hash: simHash(s), frames: log.inputs.length, round: s.round.n, match: { ...s.match }, hp: s.f.map((f) => f.hp) };
  },
  reducedEffects(on) { save.setting('effects', on ? 'reduced' : 'full'); },
  place(x0, x1) {
    const s = top().state; if (!s) return false;
    s.f[0].x = x0 * 256; s.f[1].x = x1 * 256; s.f[0].facing = x0 < x1 ? 1 : -1; s.f[1].facing = -s.f[0].facing;
    s.cam.x = ((x0 + x1) / 2) * 256;
    return true;
  },
  showBoxes(on) { const sc = top(); if (sc.toggleBoxes && !!on !== !!sc.boxesOn) sc.toggleBoxes(); return !!sc.boxesOn; },
  pause() { top().system?.('pause', 0); return this.state(); },
};
