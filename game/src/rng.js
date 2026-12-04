// Starlight Survey — small deterministic random helpers. The starfield and
// the drifting dust use one seeded generator so a given seed always paints
// the same sky, which keeps screenshots reproducible.

/** mulberry32: a tiny seeded PRNG with a decent spread for game dressing. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick a value in [min, max) from a generator. */
export function range(rand, min, max) {
  return min + rand() * (max - min);
}

/** Pick one element of an array from a generator. */
export function pick(rand, list) {
  return list[Math.floor(rand() * list.length)];
}

/** Clamp a number into [min, max]. */
export function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

/**
 * Turn a seed written as text ("deep-field") into a number a generator can
 * use, so `?seed=` accepts words as well as numbers.
 */
export function hashSeed(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Euclidean distance between two points. */
export function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}
