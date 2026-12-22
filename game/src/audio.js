// audio.js: Web Audio with three buses (music, sfx, voice) under a master
// gain. play(name) plays assets/audio/sfx/sfx-<name>.mp3, voice(line)
// assets/audio/voice/voice-<line>.mp3; a missing file is silent (remembered,
// never retried). The context is created on the first input (browsers allow
// sound only after one). M mutes.
// Loading: warm() (the title is up) fetches and decodes the menu sounds before
// the first input (decoding needs no running context); the first input starts
// a background preload of every voice line and every short sound effect.
// A sound asked for before it is in: fight sounds ({ fx: true }) are dropped
// (never late, so hits stay in sync); voice lines and menu sounds play if they
// arrive within GRACE ms. Fight sounds live on their own sub-bus, which
// pauseFx() stops (keeping long ones' place) and resumeFx() picks up again.

const ALIAS = {
  'counter-hit': 'counter', 'snap-out': 'snapout', 'throw-grab': 'throw', 'projectile-hit': 'projectile-hit',
  'special-capsule-1': 'whiff-heavy', 'special-capsule-2': 'whiff-heavy', 'special-capsule-3': 'whiff-heavy',
  // Per-god special sounds (sfx-names.js; sp1..sp3 in the design's specials order).
  'special-cthulhu-1': 'cthulhu-sp1', 'special-cthulhu-2': 'cthulhu-sp2', 'special-cthulhu-3': 'cthulhu-sp3',
  'special-shoggoth-1': 'shoggoth-sp1', 'special-shoggoth-2': 'shoggoth-sp2', 'special-shoggoth-3': 'shoggoth-sp3',
  'special-yogsothoth-1': 'yogsothoth-sp1', 'special-yogsothoth-2': 'yogsothoth-sp2', 'special-yogsothoth-3': 'yogsothoth-sp3',
  'special-elderthing-1': 'elderthing-sp1', 'special-elderthing-2': 'elderthing-sp2', 'special-elderthing-3': 'elderthing-sp3',
  'special-dagon-1': 'dagon-sp1', 'special-dagon-2': 'dagon-sp2', 'special-dagon-3': 'dagon-sp3',
  'special-migo-1': 'migo-sp1', 'special-migo-2': 'migo-sp2', 'special-migo-3': 'migo-sp3',
  'special-king-1': 'king-sp1', 'special-king-2': 'king-sp2', 'special-king-3': 'king-sp3',
  'special-shub-1': 'shub-sp1', 'special-shub-2': 'shub-sp2', 'special-shub-3': 'shub-sp3',
  'special-nyarlathotep-1': 'nyarlathotep-sp1', 'special-nyarlathotep-2': 'nyarlathotep-sp2', 'special-nyarlathotep-3': 'nyarlathotep-sp3',
};
const VOICE_ALIAS = { 'player-1-wins': 'p1-wins', 'player-2-wins': 'p2-wins', 'round-4': 'final-round' };

// Every voice line and short sound effect, preloaded after the first input.
// (The Horror beds, ~6 s each, load with the fight that can use them.)
const VOICE_LINES = ['continue', 'draw', 'fight', 'final-round', 'flawless-sanity', 'horror', 'madness', 'p1-wins', 'p2-wins',
  'round-1', 'round-2', 'round-3', 'round-4', 'sanity-lost', 'snapped-out', 'sudden-death', 'time', 'you-lose', 'you-win',
  'name-cthulhu', 'name-dagon', 'name-elder-thing', 'name-king-in-yellow', 'name-mi-go', 'name-nyarlathotep', 'name-shoggoth', 'name-shub-niggurath', 'name-yog-sothoth'];
const UI_SFX = ['menu-confirm', 'menu-move', 'menu-back', 'clay-wipe'];
const GOD_IDS = ['cthulhu', 'shoggoth', 'yogsothoth', 'elderthing', 'dagon', 'migo', 'king', 'shub', 'nyarlathotep'];
const ALL_SFX = [...UI_SFX, 'unlock', 'hit-light', 'hit-medium', 'hit-heavy', 'block', 'counter', 'whiff-light', 'whiff-heavy', 'jump', 'dash', 'land',
  'knockdown', 'ko-melt', 'throw', 'throw-break', 'projectile-hit', 'snapout', 'madness-cast', 'madness-hit', 'rotation-tick', 'timer-tick',
  'dread-50', 'dread-100', 'horror-freeze', 'horror-hit', 'horror-sting', 'squelch', 'stomp', 'bleat', 'honk',
  'trap-esoteric', 'trap-yellowsign', 'trap-spores', 'trap-gate',
  ...GOD_IDS.flatMap((g) => ['sp1', 'sp2', 'sp3', 'bark', 'madness'].map((k) => `${g}-${k}`))];
const GRACE = 400; // ms a voice line or menu sound may arrive late
const sfxUrl = (name) => `assets/audio/sfx/sfx-${ALIAS[name] || name}.mp3`;
const voiceUrl = (line) => `assets/audio/voice/voice-${VOICE_ALIAS[line] || line}.mp3`;

export function createAudio() {
  let ctx = null, master, buses = {}, decoderCtx = null;
  const buffers = new Map(); // url → AudioBuffer | null (missing) | Promise
  let muted = false;
  try { muted = localStorage.getItem('ecl-muted') === '1'; } catch {}
  let music = null, musicName = '';
  const BASE = { music: 0.55, sfx: 0.9, voice: 1 }, vols = { music: 1, sfx: 1, voice: 1 }; // (screens pass: settings volumes)
  // Fight sounds playing now: handle → { src, buf, at (ctx time it started at offset 0), vol, loop }.
  const live = new Set();
  let fxPaused = null; // [{ h, buf, offset, vol, loop }] while paused
  let preloading = false;

  function unlock() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      // master → soft limiter → speakers, so stacked Horror/intro/Madness sounds never clip
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -6; limiter.knee.value = 6; limiter.ratio.value = 12;
      limiter.attack.value = 0.003; limiter.release.value = 0.25;
      limiter.connect(ctx.destination);
      master = ctx.createGain(); master.connect(limiter);
      master.gain.value = muted ? 0 : 1;
      for (const [k, v] of [['music', 0.55], ['sfx', 0.9], ['voice', 1]]) {
        buses[k] = ctx.createGain(); buses[k].gain.value = v * (vols[k] ?? 1); buses[k].connect(master);
      }
      buses.fx = ctx.createGain(); buses.fx.connect(buses.sfx); // fight sounds (paused with the fight)
      setTimeout(preloadAll, 50);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  }
  addEventListener('keydown', unlock);
  addEventListener('pointerdown', unlock);

  // Decoding needs a context but not a running one: before the first input an
  // OfflineAudioContext decodes (its buffers play in the real context later).
  function decoder() {
    if (ctx) return ctx;
    if (!decoderCtx) {
      const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      try { decoderCtx = OAC ? new OAC(2, 1, 44100) : null; } catch { decoderCtx = null; }
    }
    return decoderCtx;
  }
  function decode(ab) {
    const d = decoder();
    if (!d) return Promise.resolve(null);
    return new Promise((res) => {
      try {
        const p = d.decodeAudioData(ab, res, () => res(null));
        if (p && p.catch) p.catch(() => res(null));
      } catch { res(null); }
    });
  }
  function load(url) {
    if (buffers.has(url)) return buffers.get(url);
    const p = fetch(url).then((r) => (r.ok ? r.arrayBuffer() : null))
      .then((ab) => (ab ? decode(ab) : null))
      .catch(() => null)
      .then((buf) => { buffers.set(url, buf); return buf; });
    buffers.set(url, p);
    return p;
  }
  // A few at a time, in order, so a slow line isn't flooded.
  async function loadAll(urls, n = 3) {
    const q = urls.filter((u) => !buffers.has(u));
    const worker = async () => { while (q.length) await load(q.shift()); };
    await Promise.all(Array.from({ length: n }, worker));
  }
  function preloadAll() {
    if (preloading) return;
    preloading = true;
    loadAll([...UI_SFX.map(sfxUrl), ...VOICE_LINES.map(voiceUrl), ...ALL_SFX.map(sfxUrl)]);
  }

  function start(buf, bus, { volume = 1, loop = false, offset = 0 } = {}) {
    const src = ctx.createBufferSource();
    src.buffer = buf; src.loop = loop;
    const g = ctx.createGain(); g.gain.value = volume;
    src.connect(g); g.connect(buses[bus]);
    src.start(0, offset);
    return src;
  }
  // A fight sound: a handle whose source can be swapped when the fight pauses and resumes.
  function startFx(buf, opts, h = { stop() { const e = h.e; live.delete(h); if (e) { try { e.src.stop(); } catch {} } h.e = null; h.stopped = true; } }) {
    const offset = opts.offset || 0;
    const src = start(buf, 'fx', opts);
    h.e = { src, buf, at: ctx.currentTime - offset, vol: opts.volume ?? 1, loop: !!opts.loop };
    live.add(h);
    src.onended = () => { if (h.e && h.e.src === src) { live.delete(h); h.e = null; } };
    return h;
  }
  function playUrl(url, bus, opts = {}) {
    if (!ctx) return null;
    const b = buffers.get(url);
    const go = (buf) => {
      if (!buf) return null;
      if (opts.fx) { if (fxPaused) return null; return startFx(buf, opts); }
      return start(buf, bus, opts);
    };
    if (b && !(b instanceof Promise)) return go(b);
    if (b === null) return null;
    const asked = performance.now();
    const p = load(url);
    // Fight sounds are never late (hits stay in sync); a voice line or menu sound may be, a little.
    if (!opts.fx) p.then((buf) => { if (buf && performance.now() - asked <= GRACE) go(buf); });
    return null;
  }

  return {
    unlock,
    play(name, opts) { return playUrl(sfxUrl(name), 'sfx', opts); },
    voice(line) { return playUrl(voiceUrl(line), 'voice'); },
    preload(names) { loadAll(names.map(sfxUrl)); },
    preloadVoice(lines) { loadAll(lines.map(voiceUrl)); },
    // Are these in (or known to be missing)? Online says "loaded" only then.
    settled(names) { return names.every((n) => buffers.has(sfxUrl(n)) && !(buffers.get(sfxUrl(n)) instanceof Promise)); },
    // The menu sounds, before the first input (call once the title is up).
    warm() { return loadAll(UI_SFX.map(sfxUrl), 4); },
    // The fight paused: stop its sounds, keeping long ones' place; resumeFx() restarts those.
    pauseFx() {
      if (!ctx || fxPaused) return;
      fxPaused = [];
      for (const h of [...live]) {
        const e = h.e; if (!e) continue;
        let off = ctx.currentTime - e.at;
        if (e.loop) off %= e.buf.duration;
        try { e.src.onended = null; e.src.stop(); } catch {}
        h.e = null; live.delete(h);
        if (e.buf.duration - off > 0.3) fxPaused.push({ h, buf: e.buf, offset: off, volume: e.vol, loop: e.loop });
      }
    },
    resumeFx() {
      if (!fxPaused) return;
      const list = fxPaused; fxPaused = null;
      if (!ctx) return;
      for (const x of list) if (!x.h.stopped) startFx(x.buf, { offset: x.offset, volume: x.volume, loop: x.loop }, x.h);
    },
    // The fight is over: forget its sounds (paused or playing).
    dropFx() {
      fxPaused = null;
      for (const h of [...live]) h.stop();
    },
    async music(name) {
      if (!ctx || musicName === name) return;
      musicName = name;
      if (music) { try { music.stop(); } catch {} music = null; }
      if (!name) return;
      const url = `assets/audio/music/music-${name}.mp3`;
      const buf = await load(url);
      if (buf && musicName === name) music = start(buf, 'music', { loop: true });
    },
    toggleMute() {
      muted = !muted;
      try { localStorage.setItem('ecl-muted', muted ? '1' : '0'); } catch {}
      if (master) master.gain.value = muted ? 0 : 1;
      return muted;
    },
    // ── added by the screens pass (menus, story, settings) ──
    // Bus volume 0..1 (music / sfx / voice), relative to each bus's mix level.
    setVolume(bus, v) { vols[bus] = v; if (buses[bus]) buses[bus].gain.value = BASE[bus] * v; },
    // Play any file on a bus (narration): returns { stop(), ended } or null.
    // ended resolves when it finishes or is stopped; missing files resolve at once.
    async file(url, bus = 'voice') {
      if (!ctx) return { stop() {}, ended: Promise.resolve(), missing: true };
      const buf = await load(url);
      if (!buf) return { stop() {}, ended: Promise.resolve(), missing: true };
      const src = ctx.createBufferSource(); src.buffer = buf; src.connect(buses[bus]);
      let done; const ended = new Promise((r) => { done = r; });
      src.onended = () => done(); src.start();
      return { stop() { try { src.stop(); } catch {} done(); }, ended, duration: buf.duration };
    },
    preloadUrl(url) { load(url); },
    get muted() { return muted; },
    get ready() { return !!ctx; },
    state: () => ({ context: ctx ? ctx.state : 'none', muted, music: musicName, loaded: [...buffers.values()].filter((b) => b && !(b instanceof Promise)).length, fxPaused: !!fxPaused, fxLive: live.size }),
  };
}
