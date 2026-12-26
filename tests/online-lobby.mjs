#!/usr/bin/env node
// tests/online-lobby.mjs: the parts of an online match that gamegen's bots skip
// (they start straight in the fight): two Netplay clients join, pick, unlock,
// lock, load, fight a little, leave in each phase, and come back while picking,
// through the real server. And what the game's screens count on from it: leaving
// at once, whether the friend is there, away or gone, a match that waits for a
// hidden page, senseless messages, and a player who stays but stops pressing.
//
//   (from server/)  npx --yes wrangler@4.176.0 dev --port 8787 --ip 127.0.0.1
//   node tests/online-lobby.mjs [--server ws://127.0.0.1:8787] [--test match,leave,rejoin,link,hidden,rematch,after,senseless,trickle]
//
// About two minutes, or side by side with --test (each on a server of its own:
// it makes twelve rooms, and a server allows ten a minute).

import rules, { createSender, readMatch } from '../game/rules.js';
import { Netplay, checksum } from '../game/netplay.js';
import { B } from '../game/rules/consts.js';

const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf('--' + name); return i >= 0 ? args[i + 1] : dflt; };
const server = opt('server', 'ws://127.0.0.1:8787');
const only = opt('test', '').split(',').filter(Boolean);
let failures = 0, checks = 0;
const ok = (c, what) => { checks++; if (!c) { failures++; console.log('  FAIL: ' + what); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// One player's page: the client, the sender, and what this player is doing.
function player(storage) {
  const np = new Netplay({ server, rules, ...(storage ? { storage } : {}) });
  const p = { np, sender: createSender(), doing: { pick: null, loaded: false, away: false, buttons: () => 0 }, events: [], end: null, ends: 0, errors: [], started: 0, gone: 0, lost: 0 };
  np.on('gone', () => { p.gone++; });
  np.on('lost', () => { p.lost++; });
  np.on('start', () => { p.started++; }).on('end', (e) => { p.end = e; p.ends++; p.events.push(...np.takeEvents()); }).on('error', (e) => p.errors.push(e.why));
  p.step = () => {
    if (np.status !== 'playing' && np.status !== 'paused') return;
    p.sender.tick(np, { ...p.doing, buttons: p.doing.buttons(np.frame) });
    p.events.push(...np.takeEvents());
  };
  p.view = () => readMatch(np.state, np.you);
  return p;
}
async function until(players, done, ms, what) { // both pages at 60 frames a second
  const t0 = Date.now(); let next = performance.now();
  while (!done() && Date.now() - t0 < ms) {
    while (next <= performance.now()) { for (const p of players) p.step(); next += 1000 / 60; }
    await sleep(Math.max(1, next - performance.now()));
  }
  ok(done(), what);
  return done();
}
const wait = (players, ms) => { const t = Date.now() + ms; return until(players, () => Date.now() >= t, ms + 1000, 'the clock'); };
async function room() {
  const a = player(), b = player();
  const { code } = await a.np.create(); a.np.ready();
  await b.np.join(code); b.np.ready();
  await until([a, b], () => a.np.status === 'playing' && b.np.status === 'playing', 5000, 'the match starts when the friend arrives');
  ok(a.view()?.phase === 'pick' && b.view()?.phase === 'pick', 'it opens on picking');
  return { a, b, all: [a, b], code };
}
const choose = (p, god, o = {}) => { p.doing.pick = { god, color: 0, locked: false, seen: false, ...o }; };
async function toLoad({ a, b, all }) {
  choose(a, 'dagon', { locked: true }); choose(b, 'king', { locked: true });
  await until(all, () => a.view().phase === 'load' && b.view().phase === 'load', 3000, 'both locked: loading');
}
async function toFight(r) {
  await toLoad(r); r.a.doing.loaded = r.b.doing.loaded = true;
  await until(r.all, () => r.all.every((p) => p.view().phase === 'fight'), 3000, 'both loaded: the fight');
}
// The page goes, without a word: its connection, and its hold on its place.
const closePage = ({ np }) => { np.left = true; np.ws.close(); np.status = 'idle'; np.letGo(); return np.storage; };
// End a match with both still there, without playing it out: one says its copy differs.
async function cutShort(r, who = r.b) {
  await wait(r.all, 1500);
  who.np.send({ t: 'sum', f: Math.floor(Math.min(r.a.np.confirmed(), r.b.np.confirmed()) / 60) * 60, h: 'different' });
  await until(r.all, () => r.all.every((p) => p.end), 2000, 'the match ends');
}
const mash = (seed) => { let x = seed, held = 0; return (f) => { if (f % 8 === 0) { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; held = (x >>> 8) & 4095; } return held; }; };
function agree(a, b) { // the last whole second both have confirmed
  const f = Math.floor(Math.min(a.np.confirmed(), b.np.confirmed(), a.np.frame, b.np.frame) / 60) * 60;
  const x = a.np.snaps.get(f), y = b.np.snaps.get(f);
  ok(x && y && checksum(x) === checksum(y), `both copies agree at frame ${f}`);
}

const tests = {
  async match() {
    const r = await room(), { a, b, all } = r;
    choose(a, 'shub'); choose(b, 'migo', { color: 1 });
    await until(all, () => a.view().friend.god === 'migo' && b.view().friend.god === 'shub', 2000, 'each sees the other\'s highlight');
    ok(a.view().friend.color === 1 && !a.view().friend.locked, 'and colour, not locked');
    choose(a, 'shub', { locked: true });
    await until(all, () => b.view().friend.locked, 2000, 'the friend sees the lock');
    choose(a, 'king');
    await until(all, () => !b.view().friend.locked && b.view().friend.god === 'king', 2000, 'and the unlock, and the change');
    choose(a, 'king', { locked: true, color: 1 }); choose(b, 'king', { locked: true, color: 1, seen: true });
    await until(all, () => all.every((p) => p.view().phase === 'load'), 2000, 'both locked: loading');
    ok(b.view().fighters[1].changed && b.view().fighters[1].color === 0, 'a mirror: the right side in the other colour');
    a.doing.loaded = true; await wait(all, 500);
    ok(b.view().phase === 'load' && b.view().friend.loaded, 'one loaded: still waiting');
    b.doing.loaded = true;
    await until(all, () => all.every((p) => p.view().phase === 'fight'), 2000, 'both loaded: the fight');
    ok(a.view().stage === b.view().stage && a.view().sim.cfg.horrorSkip.join() === 'false,true', 'stage and Horror skip');
    a.doing.buttons = mash(3); b.doing.buttons = mash(4);
    await wait(all, 8000);
    ok(all.every((p) => p.np.status === 'playing' && !p.end), 'eight seconds of fighting, no desync');
    ok(a.events.some((e) => e.t === 'announce' && e.line === 'fight') && a.events.every((e) => Number.isInteger(e.f)), 'events, with their frames');
    agree(a, b);
    console.log(`match: frames ${a.np.frame} and ${b.np.frame}, held ${JSON.stringify([a.np.held, b.np.held])}, ping ${a.np.ping} and ${b.np.ping} ms, ${a.events.length} events`);
    a.np.leave(); b.np.leave();
  },
  async leave() {
    for (const [phase, get, who] of [['pick', async () => {}, 1], ['load', toLoad, 0], ['fight', toFight, 1]]) {
      const r = await room(); await get(r);
      if (phase === 'fight') { r.a.doing.buttons = mash(8); r.b.doing.buttons = mash(9); await wait(r.all, 3000); }
      const gone = r.all[who], stays = r.all[1 - who];
      const t = Date.now(); gone.np.leave();
      await until([stays], () => stays.end && stays.np.peer.left, 1000, `${phase}: the match ends at once, and the friend has left`);
      console.log(`leave in ${phase}: ended in ${Date.now() - t} ms, winner ${stays.end?.winner}, why ${stays.end?.why}`);
      ok(stays.end?.why === 'forfeit' && stays.end?.winner === stays.np.you, `${phase}: the one who stayed wins`);
      ok(gone.np.status === 'idle' && !gone.lost && !gone.errors.length, `${phase}: quiet for the one who left`);
      stays.np.leave();
    }
  },
  // The page is reloaded while picking: a new client with the same sessionStorage.
  async rejoin() {
    const r = await room(), { a, b } = r;
    choose(a, 'shoggoth', { locked: true }); choose(b, 'elderthing', { color: 1 });
    await until(r.all, () => a.view().friend.god === 'elderthing' && b.view().friend.locked, 2000, 'both have chosen');
    let paused = false; a.np.on('gone', () => { paused = true; });
    const store = closePage(b);
    await wait([a], 1000);
    ok(paused, 'the friend is told');
    const b2 = player(store); await b2.np.rejoin();
    await until([a, b2], () => b2.np.status === 'playing' && a.np.status === 'playing', 5000, 'back in');
    const v = b2.view();
    ok(v.phase === 'pick' && v.you.god === 'elderthing' && v.you.color === 1 && v.friend.god === 'shoggoth' && v.friend.locked, 'with both choices as they were');
    choose(b2, 'elderthing', { color: 1, locked: true }); a.doing.loaded = b2.doing.loaded = true;
    await until([a, b2], () => a.view().phase === 'fight' && b2.view().phase === 'fight', 3000, 'and on to the fight');
    a.doing.buttons = mash(5); b2.doing.buttons = mash(6); await wait([a, b2], 3000); agree(a, b2);
    console.log(`rejoin: back at frame ${b2.np.frame}`);
    a.np.leave(); b2.np.leave();
  },
  // The maker's page is hidden, sending the link, when the friend comes: nothing starts until it's back.
  async link() {
    const a = player(), b = player(), all = [a, b];
    const { code } = await a.np.create(); a.np.ready(); a.np.sayAway(true);
    let told = false; a.np.on('peer', ({ here }) => { told ||= here; });
    await b.np.join(code); b.np.ready(); await wait(all, 800);
    ok(told, 'the hidden page is told that the friend is here');
    ok(all.every((p) => p.np.status === 'waiting') && b.np.peer.here === false, 'no match yet, and the friend knows why');
    a.np.sayAway(false);
    await until(all, () => all.every((p) => p.np.status === 'playing'), 1500, 'back: it starts');
    console.log('link: waited for the maker, then started');
    a.np.leave(); b.np.leave();
  },
  // A tab hidden while picking: its lock waits.
  async hidden() {
    const r = await room(), { a, b, all } = r;
    a.doing.away = true; choose(a, 'dagon', { locked: true }); choose(b, 'king', { locked: true });
    await wait(all, 1000);
    ok(b.view().phase === 'pick' && b.view().friend.away && b.view().you.locked, 'a hidden player: picking waits');
    const left = a.view().you.secondsLeft; await wait(all, 1200); ok(a.view().you.secondsLeft === left, 'and so does their time');
    a.doing.away = false;
    await until(all, () => all.every((p) => p.view().phase === 'load'), 2000, 'back: on to loading');
    a.doing.away = true; b.doing.loaded = true; await wait(all, 500);
    a.doing.away = false; await until(all, () => !b.view().friend.away, 1000, 'back while loading');
    a.doing.loaded = true; await until(all, () => all.every((p) => p.view().phase === 'fight'), 2000, 'the fight');
    console.log('hidden: waited, then went on');
    a.np.leave(); b.np.leave();
  },
  // Both ask for another in the same room: same gods, locked at once.
  async rematch() {
    const r = await room(), { a, b, all } = r; await toFight(r); await cutShort(r);
    ok(all.every((p) => p.np.peer.here && !p.np.peer.left && !p.np.peer.ready), 'both still there');
    const seed = a.np.seed;
    for (const p of all) { p.end = null; p.sender.reset(); p.np.rematch(); }
    await until(all, () => all.every((p) => p.started === 2 && p.view().phase === 'fight'), 5000, 'the rematch goes straight to the fight');
    ok(a.np.seed !== seed && a.view().fighters.map((f) => f.god).join() === 'dagon,king', 'a new seed, the same gods');
    console.log('rematch: started');
    a.np.leave(); b.np.leave();
  },
  // Leaving while paused; and on the results: away, back, a lost connection, gone.
  async after() {
    let r = await room(), { a, b } = r; await toFight(r);
    let store = closePage(b);
    await until([a], () => a.np.status === 'paused', 2000, 'a drop pauses the match');
    a.np.leave(); await sleep(200);
    const back = player(store); await back.np.rejoin();
    await until([back], () => back.end && back.np.peer.left, 1000, 'back, and told at once');
    ok(back.end?.why === 'forfeit' && back.end?.winner === 1, 'left while paused: for the one who stayed');
    console.log(`after: left while paused: ${back.end?.why}, winner ${back.end?.winner}`);
    back.np.leave();

    r = await room(); ({ a, b } = r); await toFight(r); await cutShort(r);
    b.np.sayAway(true); await until(r.all, () => !a.np.peer.here, 1000, 'in another tab: away');
    ok(!a.np.peer.left, 'but not gone'); b.np.sayAway(false); await until(r.all, () => a.np.peer.here, 1000, 'and back');
    b.np.ws.close(); await until(r.all, () => !a.np.peer.here, 1000, 'a lost connection: away');
    await until(r.all, () => a.np.peer.here && b.np.ws.readyState === 1, 4000, 'and back by itself');
    ok(b.lost === 0 && b.ends === 1 && b.np.status === 'over', 'quietly: the results stay');
    b.np.rematch(); await until(r.all, () => a.np.peer.ready, 1000, 'a rematch asked for');
    store = closePage(b); await until([a], () => !a.np.peer.here, 1000, 'then the page closed');
    a.end = null; a.np.rematch(); await wait([a], 500); ok(a.started === 1, 'no match without them');
    const b2 = player(store); a.doing.loaded = b2.doing.loaded = true; b2.doing.pick = b.doing.pick; await b2.np.rejoin();
    await until([a, b2], () => a.started === 2 && b2.started === 1 && b2.view()?.phase === 'fight' && a.view().phase === 'fight', 4000, 'back: the rematch both asked for');
    console.log('after: away, back, dropped, back, asked, closed, back: a rematch');
    await cutShort({ a, b: b2, all: [a, b2] }, b2);
    a.np.leave(); await until([b2], () => b2.np.peer.left && !b2.np.peer.here, 1000, 'gone for good');
    b2.np.leave();
  },
  // What would fill the server's memory, or break it, closes that connection; the
  // player comes back, and the match goes on. One who only says "here" counts as gone.
  async senseless() {
    const r = await room(), { a, b, all } = r; await toFight(r); r.a.doing.buttons = mash(8);
    const press = (i) => JSON.stringify({ t: 'in', f: b.np.sent, i });
    // (three million, not the attack's billion: safe even where it does get unpacked)
    for (const [raw, code] of [[press([[0, 3e6]]), 1008], [press([[0, 0]]), 1008], [press('x'), 1008], [press([[999, 1]]), 1008], ['{"t":"in"}', 1008], ['null', 1007], ['5', 1007], ['{', 1007]]) {
      let closed = 0; b.np.ws.addEventListener('close', (e) => { closed = e.code; });
      b.np.ws.send(raw); await until(all, () => closed, 2000, `${raw.slice(0, 40)} closes the connection`); ok(closed === code, `${raw.slice(0, 40)}: ${closed}, not ${code}`);
      await until(all, () => all.every((p) => p.np.status === 'playing'), 4000, 'and the player comes back');
    }
    for (const raw of ['{}', '[]', '{"t":"sum"}', '{"t":"what"}']) b.np.ws.send(raw);
    const n = b.lost; await wait(all, 1500); ok(b.lost === n && a.lost === 0 && !a.end, 'the harmless ones are ignored'); agree(a, b);
    console.log(`senseless: ${n} connections closed, frames ${a.np.frame} and ${b.np.frame}`);
    // b's page says "here" but presses nothing.
    const t = Date.now(), before = a.gone;
    while (a.gone === before && Date.now() - t < 12000) { b.np.send({ t: 'here' }); await wait([a], 500); }
    const went = Date.now() - t; ok(a.gone > before && went < 9000, `no presses: gone (after ${went} ms)`);
    b.np.send({ t: 'here' }); await wait([a], 500); ok(a.np.status === 'paused', 'a word doesn\'t bring them back');
    await until(all, () => a.np.status === 'playing', 3000, 'presses do'); await wait(all, 1500);
    ok(all.every((p) => p.np.status === 'playing' && !p.end), 'and the match goes on'); agree(a, b);
    console.log(`senseless: gone after ${(went / 1000).toFixed(1)} s without presses, back with them`);
    a.np.leave(); b.np.leave();
  },
  // A word now and then, and one frame of presses every nine seconds, holds nobody up for long.
  async trickle() {
    const r = await room(), { a, b } = r; await toFight(r); await wait(r.all, 1000);
    const t = Date.now(); let n = 0;
    while (!a.end && Date.now() - t < 75000) { b.np.send({ t: 'here' }); if (++n % 9 === 0) { b.np.send({ t: 'in', f: b.np.sent, i: [[0, 1]] }); b.np.sent++; } await wait([a], 1000); }
    ok(a.end?.why === 'forfeit' && a.end?.winner === 0, 'the one who plays wins');
    console.log(`trickle: over after ${Math.round((Date.now() - t) / 1000)} s`);
    a.np.leave(); b.np.leave();
  },
};

for (const [name, fn] of Object.entries(tests)) {
  if (only.length && !only.includes(name)) continue;
  try { await fn(); } catch (e) { failures++; console.log(`  FAIL: ${name}: ${e.message}`); if (process.env.DEBUG) console.log(e.stack); }
}
console.log(failures ? `${failures} of ${checks} check(s) failed` : `all ${checks} checks passed`);
process.exit(failures ? 1 : 0);
