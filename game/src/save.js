// save.js: everything kept between visits, in localStorage under `ecl-save`
// (controls keep their own `ecl-keys-*` / `ecl-pad` keys, mute `ecl-muted`).
// A small versioned JSON object; a missing or broken save starts fresh.

const KEY = 'ecl-save';
const FRESH = () => ({
  v: 1,
  unlocked: [],            // gods opened by story
  clears: {},              // god → true (story finished with it: a crest on its portrait)
  endings: {},             // god → true (Gallery)
  horrorSeen: {},          // god → true (finisher may be skipped by its winner)
  tips: false,             // the first-fight tips were shown
  onlineMad: false,        // maddened online once (the larger Snap Out plate was shown)
  howtoAsked: false,       // "How to Play first?" was asked
  storyDiff: 'normal',
  run: null,               // a Story / Ladder run in progress (modes.js), for "Resume"
  howtoSeen: false,        // How to Play was opened (then "How to Play first?" isn't asked)
  cpuLevel: 4,
  settings: {
    music: 0.7, sfx: 0.9, voice: 1, rounds: 3, timer: 99, vibration: true,
    effects: 'full',        // 'full' | 'reduced' | 'off' (reduced motion)
    showInputs: false, openAll: false,
  },
});

// Keep only the saved fields whose type matches the fresh save's (a null, a
// number where a list belongs, or a hand-edited value starts from the default).
// `run` may be null or an object.
const kind = (x) => (x === null ? 'null' : Array.isArray(x) ? 'array' : typeof x);
const NULLABLE = { run: 'object' };
export function sanitize(raw) {
  const out = FRESH();
  if (!raw || kind(raw) !== 'object' || raw.v !== 1) return out;
  for (const k of Object.keys(out)) {
    if (!(k in raw)) continue;
    const v = raw[k];
    if (k === 'settings') {
      if (kind(v) !== 'object') continue;
      for (const sk of Object.keys(out.settings)) if (sk in v && kind(v[sk]) === kind(out.settings[sk]) && (typeof v[sk] !== 'number' || Number.isFinite(v[sk]))) out.settings[sk] = v[sk];
    } else if (kind(v) === kind(out[k]) || (NULLABLE[k] && (v === null || kind(v) === NULLABLE[k]))) {
      if (typeof v === 'number' && !Number.isFinite(v)) continue;
      out[k] = k === 'unlocked' ? v.filter((g) => typeof g === 'string') : v;
    }
  }
  return out;
}

let data = FRESH();
try {
  data = sanitize(JSON.parse(localStorage.getItem(KEY) || 'null'));
} catch {}

export const save = {
  get data() { return data; },
  get settings() { return data.settings; },
  write() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch {} },
  set(k, v) { data[k] = v; this.write(); },
  setting(k, v) { data.settings[k] = v; this.write(); },
  isUnlocked(god) { return !['nyarlathotep', 'king', 'yogsothoth'].includes(god) || data.unlocked.includes(god); },
  unlock(god) { if (!data.unlocked.includes(god)) { data.unlocked.push(god); this.write(); return true; } return false; },
  reset() { data = FRESH(); this.write(); },
};
