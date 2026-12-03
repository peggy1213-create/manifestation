/**
 * A tiny seedable generator, so anything that looks random in the app can be
 * replayed in a test. `Math.random` is never called in src/core: a card draw
 * that cannot be reproduced cannot be tested, and a jar that re-arranges its
 * marbles on every render would not feel like the same jar.
 */
export type Random = () => number;

/** 32-bit hash (FNV-1a), so a seed can be a readable string. */
export function hashSeed(value: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/** mulberry32: small, fast, and good enough for picking a card. */
export function createRandom(seed: number | string): Random {
  let state = (typeof seed === 'string' ? hashSeed(seed) : seed >>> 0) || 0x9e3779b9;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let drawn = Math.imul(state ^ (state >>> 15), 1 | state);
    drawn = (drawn + Math.imul(drawn ^ (drawn >>> 7), 61 | drawn)) ^ drawn;
    return ((drawn ^ (drawn >>> 14)) >>> 0) / 4_294_967_296;
  };
}

/** Picks one item by weight. Items with weight <= 0 are never picked. */
export function pickWeighted<T>(
  items: readonly T[],
  weightOf: (item: T) => number,
  random: Random,
): T | null {
  const weights = items.map((item) => Math.max(0, weightOf(item)));
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  if (total <= 0) return null;

  let roll = random() * total;
  for (let index = 0; index < items.length; index += 1) {
    roll -= weights[index] ?? 0;
    if (roll < 0) return items[index] ?? null;
  }
  // Only reachable through floating-point drift at the very end of the range.
  return items[items.length - 1] ?? null;
}
