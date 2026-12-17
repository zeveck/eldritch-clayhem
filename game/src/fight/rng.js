// fight/rng.js: a seeded integer RNG whose whole state is one uint32 kept in
// sim state (mulberry32), so the fight replays exactly. Never Math.random.

// Advance the seed held at obj[key] and return a uint32.
export function next(obj, key = 'rng') {
  let a = (obj[key] + 0x6d2b79f5) >>> 0;
  obj[key] = a;
  let t = Math.imul(a ^ (a >>> 15), a | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return (t ^ (t >>> 14)) >>> 0;
}

// Integer in [0, n).
export function int(obj, n, key = 'rng') {
  return next(obj, key) % n;
}

// True with probability pct / 100.
export function chance(obj, pct, key = 'rng') {
  return int(obj, 100, key) < pct;
}

// Mix a seed so nearby seeds give unrelated streams.
export function mix(seed) {
  let h = (seed ^ 0x9e3779b9) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}
