// online.js: online play (design/GAME_DESIGN.md, "Online play"): the room, the
// connection and the match, for the screens in screens/online.js and
// screens/online-battle.js. The rules are ../rules.js and the rollback is
// gamegen's ../netplay.js; this file
//   - sends this player's presses every fixed step (update(), from main.js), and
//     from a Web Worker's timer while the page is hidden and nobody is fighting;
//   - opens the screen each phase of the match calls for;
//   - hands on what happened: at once (hits, dust), or once both sides' presses
//     have confirmed it (announcer, Madness, KO, Horror);
//   - keeps what the screens need to come back as they were (the score, the gods),
//     beside the place in the room that netplay.js keeps: over a reload, and for a
//     tab closed by mistake.

import { Netplay, serverAddress } from '../netplay.js';
import rules, { createSender, readMatch } from '../rules.js';
import { B } from '../rules/consts.js';
import { loadSprites, makeLook, releaseSprites } from './render/sprites.js';
import { loadImg } from './ui/kit.js';
import { stageUrl } from './data/gods.js';
import { createStore } from './store.js';

const SERVER = 'https://eldritch-clayhem.royal-firefly-5112.workers.dev'; // the published server
const STEP = 1000 / 60;
const RECORDS = 'ecl-online';   // localStorage: { a place's token: { rec, at } }, see record()
const RECORD_LIFE = 60 * 60 * 1000;
const RELOADED = 'ecl-online-reloaded';
const BUTTONS = B.L | B.M | B.H | B.E | B.THROW | B.MAD | B.SNAP | B.DASH;
const CODE = /^[BCDFGHJKLMNPQRSTVWXZ]{5}$/;
const SLOW_FOR = 30;            // frames of a slow connection before it says so

const session = createStore('sessionStorage'), local = createStore('localStorage');
local.removeItem('ecl-seats'); // (an older version's)

const read = (store, key) => { try { return JSON.parse(store.getItem(key) || 'null'); } catch { return null; } };
const write = (store, key, v) => { try { if (v === null) store.removeItem(key); else store.setItem(key, JSON.stringify(v)); } catch {} };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// The room's code in whatever was typed or pasted: a code, or a link with ?room=.
export function codeIn(text) {
  const link = /[?&]room=([A-Za-z]{5})(?![A-Za-z])/.exec(text);
  const s = (link ? link[1] : text).toUpperCase().replace(/[^A-Z]/g, '');
  return CODE.test(s) ? s : null;
}

export function createOnline(app) {
  const { input, save, audio } = app;
  let np = null, sender = null;
  let S = null;            // this session (one room), see fresh()
  const title = document.title;
  const address = serverAddress(SERVER);
  const available = /^(https?|wss?):\/\//.test(address);

  const fresh = () => ({
    code: '', you: 0, token: '', screen: '', asked: '', // asked: 'create' | 'join' | 'resume'
    rec: null,             // what was kept of this room, coming back to it
    roomAt: 0, arrivedAt: 0, chimed: false,
    want: null,            // { god, color, locked }: this player's picking
    loaded: false, mute: false, block: 0,
    auto: false,           // a rematch with the same god: locked at once
    startedAt: 0, now: [], recent: [],
    lost: false, goneUntil: 0,
    ended: null, play: null,
    score: [0, 0], again: false, againAt: 0,
    slowFor: 0, steadyAt: 0,
  });

  // ── the match, kept for a way back ──
  function records() {
    const all = read(local, RECORDS) || {};
    return Object.fromEntries(Object.entries(all).filter(([, r]) => r?.rec && Date.now() - r.at < RECORD_LIFE));
  }
  const recordOf = (token) => records()[token]?.rec || null;
  function dropRecord(token) { const all = records(); delete all[token]; write(local, RECORDS, all); }
  function record(more = {}) {
    if (!S?.token) return;
    const m = np?.state && readMatch(np.state, np.you);
    const old = recordOf(S.token);
    const seed = np?.seed ?? S.rec?.seed ?? null;
    const rec = {
      ...(old && old.seed === seed ? old : {}), code: S.code, you: S.you, score: S.score, seed,
      ...(m?.fighters ? { gods: m.fighters.map((f) => f.god), looks: m.fighters.map((f) => (f.color ? 'p2' : null)) } : {}),
      ...(m ? { stage: m.stage, picks: [0, 1].map((i) => (i === np.you ? m.you.god : m.friend.god)) } : {}),
      want: S.want, ...more,
    };
    write(local, RECORDS, { ...records(), [S.token]: { rec, at: Date.now() } });
  }
  function recall(rec) {
    S.rec = rec; S.score = rec.score || [0, 0]; S.want = rec.want || null;
    S.arrivedAt = 1; // (no "Your friend is here!" for someone who knew)
  }

  // ── connecting ──
  function connect() {
    np = new Netplay({ server: address, rules });
    sender = createSender();
    const mine = np, on = (name, fn) => np.on(name, (e) => { if (np === mine) fn(e || {}); });
    on('room', ({ code, you }) => {
      const first = !S.code;
      S.code = code; S.you = you; S.token = np.token; S.roomAt = performance.now(); S.lost = false;
      if (!first) return;
      const rec = !S.rec && recordOf(np.token); // (the link opened again, after a tab closed by mistake)
      if (rec && rec.code === code) recall(rec);
      if (!np.picked) np.ready();
      record();
      if (S.asked === 'create') show('room');
    });
    // Nothing starts while the maker is off sending the link: this calls them back.
    on('peer', ({ here }) => { if (here && S.screen === 'room' && document.hidden) arrive(); });
    on('start', ({ resumed }) => {
      S.lost = false; S.goneUntil = 0; S.startedAt = performance.now();
      S.now = []; S.recent = []; steady();
      if (!resumed) {
        sender.reset();
        S.ended = null; S.play = null; S.loaded = false; S.again = false; S.mute = false; S.block = 0;
        S.want = { god: S.want?.god || (S.you === 0 ? 'cthulhu' : 'shoggoth'), color: S.want?.color || 0, locked: S.auto };
        if (!S.arrivedAt) { S.arrivedAt = performance.now(); if (!S.chimed) arrive(); }
      } else {
        const p = readMatch(np.state, np.you).you;
        if (p.chosen || !S.want) S.want = { god: p.god, color: p.color, locked: p.locked };
      }
      record();
      route();
    });
    on('gone', ({ seconds }) => { steady(); S.goneUntil = performance.now() + seconds * 1000; });
    on('back', () => { steady(); S.goneUntil = 0; });
    on('lost', () => { steady(); S.lost = true; });
    on('end', (end) => {
      take(end.frame);
      S.lost = false; S.goneUntil = 0;
      finish(end);
    });
    on('error', ({ why }) => fail(why));
  }
  function arrive() {
    S.chimed = true;
    audio.play('unlock');
    if (document.hidden) document.title = 'Your friend is here!';
  }
  // One side has just gone or come back: the frames held for that aren't a slow connection.
  function steady() { S.slowFor = 0; S.steadyAt = performance.now() + 1500; }
  // No answer at all (a server that never replies): the same as not reachable.
  function giveUpSoon() {
    const mine = np;
    setTimeout(() => { if (np === mine && np && np.status === 'connecting') { fail('unreachable'); } }, 15000);
  }

  function begin(asked) {
    close();
    S = fresh(); S.asked = asked;
    clock.start();
    input.setDevice(0, 'kb:solo'); input.setDevice(1, 'cpu'); // the solo keys and any controller, whichever side
    if (!available) { fail('unreachable'); return false; }
    return true;
  }
  function create() {
    if (!begin('create')) return;
    connect(); show('connecting');
    giveUpSoon();
    np.create().catch(() => {});
  }
  function join(code) { // (netplay takes up a place this browser already had there)
    if (!begin('join')) return;
    S.joining = code;
    connect(); show('connecting');
    giveUpSoon();
    np.join(code).catch(() => {});
  }

  // After a reload in a room: back to it, with the match's art fetched first.
  // Returns false when there's nothing to go back to.
  function resume() {
    try { return goBack(); } catch (e) { // (whatever was in the storage, the game opens)
      console.warn('online: no way back into the room', e);
      try { close(); } catch { np = null; S = null; }
      forget();
      return false;
    }
  }
  function goBack() {
    const saved = read(session, 'netplay');
    const link = invited();
    if (!available || !saved || !CODE.test(saved.code) || typeof saved.token !== 'string' || (link && link !== saved.code)) { forget(); return false; }
    const r = recordOf(saved.token);
    begin('resume');
    S.token = saved.token; S.arrivedAt = 1;
    if (r) { recall(r); S.you = r.you | 0; }
    connect();
    show('resume');
    clearInvite();
    const mine = S;
    (async () => {
      // A copy of this tab (Duplicate tab) has the same place: the first one keeps it.
      const ours = await np.hold(saved.token, 15);
      if (S !== mine) return;
      if (!ours) { np = null; S = null; clock.stop(); forget(); app.go(app.screens.title()); return; }
      if (r?.gods) {
        const g = r.gods.filter(Boolean), looks = r.looks || [];
        releaseSprites(g, looks);
        await Promise.race([Promise.all([...g.map((x) => loadSprites(x).promise), ...looks.map((l, i) => l && makeLook(g[i], l) && null), r.stage && loadImg(stageUrl(r.stage))]), sleep(15000)]);
      }
      if (S !== mine) return;
      giveUpSoon();
      (np.rejoin() || Promise.reject()).catch(() => {});
    })().catch(() => { if (S === mine) { close(); app.go(app.screens.title()); } });
    return true;
  }
  function forget() { write(session, 'netplay', null); }

  // ── leaving ──
  function close() { // let go of everything, at once; the friend is told, and wins a match that's on
    const n = np, token = S?.token;
    np = null;
    n?.leave();
    if (token) { n?.forget(token); dropRecord(token); }
    detach();
  }
  function detach() { // the same, but the place in the room is still ours (or another tab's)
    np?.letGo();
    np = null;
    clock.stop();
    document.title = title;
    S = null;
  }
  function leave(then = () => app.toMenu()) { close(); then(); }
  function fail(why) {
    const o = { why, code: S.code || S.joining || '', was: S.code ? 'in' : S.asked };
    // A reload while the server can't be reached keeps the place, to try again.
    if (why === 'elsewhere') { detach(); forget(); } else if (o.was === 'resume' && why === 'unreachable') detach(); else close();
    app.go(app.screens.onlineProblem(o));
  }

  // ── every fixed step (main.js), and the hidden page's timer ──
  function update() {
    if (!S || !np) return;
    tick(false);
    if (S && np) route();
    // In a room with no match yet (just joined, or back after a reload).
    if (S && np && np.status === 'waiting' && ['connecting', 'resume'].includes(S.screen) && performance.now() - S.roomAt > 400) show('room');
  }
  function tick(away) {
    if (np.status !== 'playing' && np.status !== 'paused') { if (!away) input.endFrame(); return; }
    let buttons = 0;
    if (!away) {
      input.poll();
      if (S.screen === 'fight') {
        const raw = input.bits(0);
        S.block &= raw; // held since the Leave panel closed: not presses until let go
        if (S.mute || window.gameReport?.isOpen?.()) S.block = raw & BUTTONS;
        else buttons = raw & ~S.block;
      }
    }
    const w = S.want;
    const ok = sender.tick(np, { buttons, pick: w && { ...w, seen: !!save.data.horrorSeen[w.god] }, loaded: S.loaded, away });
    if (!away && (ok || S.mute || np.status === 'paused')) input.endFrame();
    // Slow (netplay's word for it) for half a second. Not while the fight opens (loading
    // makes both sides wait), and not just after one of them came back.
    const fighting = np.state?.phase === 'fight' && np.state.sim.frame > 60 && performance.now() > S.steadyAt;
    S.slowFor = fighting && np.quality === 'slow' ? S.slowFor + 1 : 0;
    take();
  }

  // ── what happened ──
  // Big ones wait until both sides' presses are in for their frame: no replay takes them back.
  const BIG = new Set(['announce', 'madden', 'ko', 'horror', 'match']);
  const isBig = (e) => BIG.has(e.t) || (e.t === 'sound' && (e.name === 'ko-melt' || /^(madness|horror)-hit$/.test(e.name)));
  const limit = () => Math.min(np.confirmed(), np.rollbackFrom, np.frame); // frames before this are certain
  function take(endFrame) {
    for (const e of np.takeEvents()) {
      if (isBig(e)) continue;
      // The same hit again, a little earlier or later, because a replay moved it: heard once.
      const key = `${e.t}:${e.name || e.kind || ''}:${e.side ?? ''}`;
      const replayed = e.f < np.frame - 1;
      if (replayed && S.recent.some((r) => r.key === key && Math.abs(r.f - e.f) <= 12)) continue;
      S.recent.push({ key, f: e.f });
      if (S.recent.length > 60) S.recent.shift();
      S.now.push(e);
    }
    const sure = np.takeConfirmed().filter((e) => endFrame === undefined || e.f < endFrame);
    for (const e of sure) if (isBig(e)) S.now.push({ ...e, with: sure.filter((x) => x.f === e.f) });
    if (S.now.length > 400) S.now.splice(0, S.now.length - 400); // (nobody is drawing)
  }
  function sureState() {
    if (!np?.state) return null;
    if (S.ended) return S.play ? S.play.state : np.state;
    return np.snaps.get(limit()) || np.state;
  }

  // ── which screen ──
  function show(screen, o) {
    S.screen = screen;
    if (screen === 'connecting') app.go(app.screens.onlineWait({ text: 'Connecting…' }));
    else if (screen === 'resume') app.go(app.screens.onlineWait({ text: 'Getting back to your room…' }), { wipe: false });
    else if (screen === 'room') app.go(S.you === 0 ? app.screens.onlineRoom() : app.screens.onlineWait({ text: 'You\'re in! Waiting for your friend…' }));
    else if (screen === 'pick') app.go(app.screens.onlinePick());
    else if (screen === 'load') app.go(app.screens.onlineVs(o));
    else if (screen === 'fight') app.go(app.screens.onlineBattle());
    else if (screen === 'result') app.go(app.screens.onlineResults(o));
  }
  // The certain state decides (a wrong guess never opens a screen).
  function route() {
    if (S.ended || !np.state) return;
    const m = readMatch(sureState(), np.you);
    if (m.phase === 'pick' && S.screen !== 'pick') {
      // A rematch both locked at once goes straight on, without a glimpse of picking.
      if (S.auto && performance.now() - S.startedAt < 700) return;
      show('pick');
    } else if (m.phase === 'load' && S.screen !== 'load') {
      record();
      show('load', { gods: m.fighters.map((f) => f.god), looks: m.fighters.map((f) => (f.color ? 'p2' : null)), changed: m.fighters[1].changed, stage: m.stage, min: S.auto ? 50 : 90 });
    } else if (m.phase === 'fight' && S.screen !== 'fight') { record(); show('fight'); }
  }

  // The match is over: end.winner is the server's, always.
  function finish(end) {
    const m = np.state && readMatch(np.state, np.you);
    const rec = recordOf(S.token) || S.rec || {};
    const you = S.you, w = end.winner;
    S.again = false;
    const begun = m ? !!m.sim : rec.seed ? !!rec.gods : true; // a leave before the fight isn't a win
    const left = end.why === 'forfeit' && w === you;
    if (!rec.ended || rec.ended.seed !== (np.seed ?? rec.seed ?? null)) {
      if (begun) { if (w === you) S.score[0]++; else if (w === 1 - you) S.score[1]++; }
    }
    const note = end.why === 'forfeit' ? (left ? 'Your friend left' : w === null ? 'The match was interrupted' : 'You were away too long')
      : { timeout: 'The match ran too long', desync: 'Your games stopped matching, so the match was ended', interrupted: 'The match was interrupted' }[end.why]
      || '';
    S.ended = {
      winner: w, why: end.why, note, friendLeft: left, begun,
      gods: m?.fighters?.map((f) => f.god) || rec.gods || (m ? [0, 1].map((i) => (i === you ? m.you.god : m.friend.god)) : rec.picks) || ['cthulhu', 'shoggoth'],
      looks: m?.fighters?.map((f) => (f.color ? 'p2' : null)) || rec.looks || [null, null],
      stage: m?.stage || rec.stage || 'rlyeh', perfect: !!m && m.flawless && (w === 0 || w === 1),
    };
    // Reloaded on the results: as they were (the server only says who won, not who left).
    const seed = np.seed ?? rec.seed ?? null;
    if (rec.ended?.shown && rec.ended.seed === seed) S.ended = rec.ended.shown;
    record({ ended: { seed, shown: S.ended } });
    // The fight's own screen plays on to the winner's pose, then asks for the results.
    if (S.screen === 'fight') {
      if (m?.sim?.match.over) S.play = { state: structuredClone(np.state), frame: np.frame };
    } else results();
  }
  function results() { show('result', S.ended); }

  // ── after a match ──
  function rematch(change) {
    if (!S?.ended || S.again) return; // (the next match may just have begun)
    S.auto = !change;
    if (S.want) S.want.locked = false;
    S.again = true; S.againAt = performance.now();
    np.rematch(); // (with the connection lost for a moment, netplay asks once it's back)
  }

  // ── the hidden page ──
  // Browsers stop drawing a hidden tab and slow its timers, but not a worker's:
  // while picking and loading, that keeps this player in the room.
  const clock = (() => {
    let w = null, url = '', slow = 0, last = 0;
    const beat = () => {
      const now = performance.now();
      if (!document.hidden || !np) { last = now; return; }
      let due = Math.min(60, Math.floor((now - last) / STEP));
      last = due < 60 ? last + due * STEP : now;
      while (due-- > 0 && np?.state && S && !S.ended) {
        // In the fight it counts as gone, after 3 s (its first frames may be a wrong guess).
        if (np.state.phase === 'fight' && np.state.sim.frame >= 16) return;
        tick(true);
        if (np && S) route();
      }
    };
    return {
      start() {
        last = performance.now();
        if (w || slow) return;
        try {
          url = URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 1000 / 60);'], { type: 'text/javascript' }));
          w = new Worker(url);
          w.onmessage = beat;
        } catch { slow = setInterval(beat, 250); }
      },
      stop() { w?.terminate(); w = null; if (url) URL.revokeObjectURL(url); url = ''; clearInterval(slow); slow = 0; },
    };
  })();
  document.addEventListener('visibilitychange', () => { if (!document.hidden && document.title !== title) document.title = title; });

  // ── links ──
  const param = () => new URLSearchParams(location.search).get('room');
  function invited() { const r = param(); return r ? codeIn(r) : null; }
  function setInvite(code) {
    const u = new URL(location.href);
    if (code) u.searchParams.set('room', code); else u.searchParams.delete('room');
    history.replaceState(null, '', u.pathname + u.search + u.hash);
  }
  function clearInvite() { if (param() !== null) setInvite(null); }
  function link() {
    const server = new URLSearchParams(location.search).get('server'); // (testing)
    return `${location.origin}${location.pathname.replace(/index\.html$/, '')}?room=${S.code}${server ? `&server=${encodeURIComponent(server)}` : ''}`;
  }

  // "Out of date": get the new version, keeping the code. A plain reload would
  // serve the offline worker's old copy again. Resolves only if there is none yet.
  async function reload(code) {
    const pwa = window.gamePwa;
    if (code) setInvite(code);
    const tried = +(read(session, RELOADED) || 0);
    if (pwa && pwa.state !== 'dev' && pwa.state !== 'none') {
      pwa.registerWorker?.();
      const until = performance.now() + 45000, wait = () => performance.now() < until;
      while (!pwa.reg && wait()) await sleep(200);
      while (pwa.state === 'checking' && wait()) await sleep(200);
      await pwa.check();
      while (pwa.state === 'checking' && wait()) await sleep(200);
      if (pwa.ready && pwa.restart(() => save.write())) await sleep(12000);
    } else if (!(Date.now() - tried < 5 * 60 * 1000)) {
      write(session, RELOADED, Date.now());
      await sleep(600); // (long enough to read)
      location.reload();
      await sleep(12000);
    } else await sleep(700);
    return false;
  }

  const connected = () => np?.ws?.readyState === 1;

  return {
    update, create, join, leave, resume, rematch, results, reload,
    invited, clearInvite, link,
    joinInvited() { const code = invited(); clearInvite(); if (code) join(code); else app.toMenu(); },
    get active() { return !!S; },
    get code() { return S?.code || ''; },
    get you() { return S?.you ?? 0; },
    get score() { return S?.score || [0, 0]; },
    get lost() { return !!S?.lost; },
    // Seconds until the friend, who dropped, has lost; null while they're here.
    get goneFor() { return S?.goneUntil && !S.ended ? Math.max(0, Math.ceil((S.goneUntil - performance.now()) / 1000)) : null; },
    get ended() { return S?.ended || null; },
    // On the results with the next match begun: picking, or the fight, is about to open.
    get starting() { return !!S && S.screen === 'result' && !S.ended; },
    // 'asked', or 'connecting' while the connection is lost.
    get again() { return !S?.again ? '' : connected() ? 'asked' : 'connecting'; },
    get againFor() { return S ? (performance.now() - S.againAt) / 1000 : 0; },
    // After a match: the friend wants a rematch, isn't looking (another tab, or the page
    // closed), or has left; and the room itself is gone.
    get friendAgain() { return !!S?.ended && !!np?.peer.ready; },
    get friendAway() { return !!S?.ended && np?.peer.here === false; },
    get friendLeft() { return !!S?.ended && !!np?.peer.left; },
    get closed() { return !!S?.ended && !!np?.peer.left && !connected(); },
    get arrived() { return !!S && performance.now() - S.arrivedAt < 3500 && S.arrivedAt > 1; },
    // Picking: the match's view of both, with this player's own choice as it is now.
    picking() {
      const m = readMatch(np.state, np.you);
      return m.you.auto ? m : { ...m, you: { ...m.you, ...S.want } };
    },
    choose(want) { S.want = want; },
    match: () => (np?.state ? readMatch(np.state, np.you) : null),
    ready() { S.loaded = true; },
    // The fight: what to draw now, and the part of it that is certain.
    sim: () => (S?.play ? S.play.state : np?.state)?.sim || null,
    sure: () => sureState()?.sim || null,
    events() { const e = S.now; S.now = []; return e; },
    playOn() { if (S.play) rules.step(S.play.state, [0, 0], S.play.frame++); },
    // The Leave panel and the bug form: the fight gets no presses, and what is held stays out until let go.
    mute(on) { if (S) S.mute = on; },
    get slow() { return !!S && S.slowFor >= SLOW_FOR; },
    debug: () => (np ? { status: np.status, code: np.code, you: np.you, frame: np.frame, confirmed: np.confirmed(), ping: np.ping, quality: np.quality, held: { ...np.held }, screen: S?.screen, score: S?.score.slice(), ended: S?.ended, again: S?.again, peer: { ...np.peer } } : { status: S ? 'connecting' : 'idle', available }),
    debugMatch: () => (np?.state ? JSON.parse(JSON.stringify(np.state)) : null),
    drop: () => np?.ws?.close(), // tests: the connection, cut
  };
}
