// Deterministic seeded random numbers, so every level is the same maze
// for every keeper who walks it, and screenshots can be retaken exactly.

export function hashSeedText(text) {
  let hash = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function makeSeededRng(seed) {
  let state = (typeof seed === "string" ? hashSeedText(seed) : seed >>> 0) || 1;
  function nextFloat() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function nextInt(limit) {
    return Math.floor(nextFloat() * limit);
  }
  function pick(list) {
    return list[nextInt(list.length)];
  }
  function shuffle(list) {
    const copy = list.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = nextInt(i + 1);
      const held = copy[i];
      copy[i] = copy[j];
      copy[j] = held;
    }
    return copy;
  }
  function chance(probability) {
    return nextFloat() < probability;
  }
  return { nextFloat, nextInt, pick, shuffle, chance };
}
