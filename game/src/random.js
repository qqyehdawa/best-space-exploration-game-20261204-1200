// Starlight Voyage — a small seeded random generator.
// The same seed always charts the same star system, so a screenshot query
// such as ?shot=planet&seed=1 renders the same chart every time.

export function hashSeed(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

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

export function makeRng(seedText) {
  const rand = mulberry32(hashSeed(String(seedText)));
  return {
    // A float in [0, 1).
    next() {
      return rand();
    },
    // A float in [min, max).
    range(min, max) {
      return min + rand() * (max - min);
    },
    // An integer in [min, max] inclusive.
    int(min, max) {
      return min + Math.floor(rand() * (max - min + 1));
    },
    // One element of an array.
    pick(list) {
      return list[Math.floor(rand() * list.length)];
    },
  };
}
