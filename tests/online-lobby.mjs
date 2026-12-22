#!/usr/bin/env node
// tests/online-lobby.mjs: the parts of an online match that gamegen's bots skip
// (they start straight in the fight): two Netplay clients join, pick, unlock,
// lock, load, fight a little, leave in each phase, and come back while picking,
// through the real server.
//
//   (from server/)  npx --yes wrangler@4.176.0 dev --port 8787 --ip 127.0.0.1
//   node tests/online-lobby.mjs [--server ws://127.0.0.1:8787] [--test match,leave,rejoin,hidden,rematch]
//
// About 30 s. Makes eight rooms, and the server allows ten a minute.

import rules, { createSender, readMatch, settle } from '../game/rules.js';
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
  const p = { np, sender: createSender(), doing: { pick: null, loaded: false, away: false, buttons: () => 0 }, events: [], end: null, errors: [], started: 0 };
  np.on('start', () => { p.started++; }).on('end', (e) => { p.end = e; settle(np, e); p.events.push(...np.takeEvents()); }).on('error', (e) => p.errors.push(e.why));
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
      const t = Date.now(); gone.sender.leave();
      await until(r.all, () => gone.end && stays.end, 2000, `${phase}: the match ends`);
      console.log(`leave in ${phase}: ended in ${Date.now() - t} ms, winner ${stays.end?.winner}, why ${stays.end?.why}`);
      ok(stays.end?.winner === stays.np.you && gone.end?.winner === stays.np.you, `${phase}: the one who stayed wins`);
      ok(stays.view().left === 'friend' && gone.view().left === 'you', `${phase}: both know who left`);
      ok(stays.events.some((e) => e.t === 'left'), `${phase}: the left event`);
      gone.np.leave(); stays.np.leave();
    }
  },
  // The page is reloaded while picking: a new client with the same sessionStorage.
  async rejoin() {
    const r = await room(), { a, b } = r;
    choose(a, 'shoggoth', { locked: true }); choose(b, 'elderthing', { color: 1 });
    await until(r.all, () => a.view().friend.god === 'elderthing' && b.view().friend.locked, 2000, 'both have chosen');
    let paused = false; a.np.on('gone', () => { paused = true; });
    b.np.left = true; b.np.ws.close(); b.np.status = 'idle';
    await wait([a], 1000);
    ok(paused, 'the friend is told');
    const b2 = player(b.np.storage); await b2.np.rejoin();
    await until([a, b2], () => b2.np.status === 'playing' && a.np.status === 'playing', 5000, 'back in');
    const v = b2.view();
    ok(v.phase === 'pick' && v.you.god === 'elderthing' && v.you.color === 1 && v.friend.god === 'shoggoth' && v.friend.locked, 'with both choices as they were');
    choose(b2, 'elderthing', { color: 1, locked: true }); a.doing.loaded = b2.doing.loaded = true;
    await until([a, b2], () => a.view().phase === 'fight' && b2.view().phase === 'fight', 3000, 'and on to the fight');
    a.doing.buttons = mash(5); b2.doing.buttons = mash(6); await wait([a, b2], 3000); agree(a, b2);
    console.log(`rejoin: back at frame ${b2.np.frame}`);
    a.np.leave(); b2.np.leave();
  },
  // The maker's tab is hidden (sending the link): its lock waits.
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
  // Leaving ends a match; both ask for another in the same room: same gods, locked at once.
  async rematch() {
    const r = await room(), { a, b, all } = r; await toFight(r);
    const seed = a.np.seed; b.sender.leave();
    await until(all, () => a.end && b.end, 2000, 'the first match ends');
    for (const p of all) { p.end = null; p.sender.reset(); p.np.rematch(); }
    await until(all, () => all.every((p) => p.started === 2 && p.view().phase === 'fight'), 5000, 'the rematch goes straight to the fight');
    ok(a.np.seed !== seed && a.view().fighters.map((f) => f.god).join() === 'dagon,king' && a.view().left === null, 'a new seed, the same gods');
    console.log('rematch: started');
    a.np.leave(); b.np.leave();
  },
};

for (const [name, fn] of Object.entries(tests)) {
  if (only.length && !only.includes(name)) continue;
  try { await fn(); } catch (e) { failures++; console.log(`  FAIL: ${name}: ${e.message}`); if (process.env.DEBUG) console.log(e.stack); }
}
console.log(failures ? `${failures} of ${checks} check(s) failed` : `all ${checks} checks passed`);
process.exit(failures ? 1 : 0);
