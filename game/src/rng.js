// Seeded random so a battle can be replayed from ?seed=N.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return function rng() {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}
export function rollInt(rng, lo, hi) {
  return lo + Math.floor(rng() * (hi - lo + 1));
}
export function seedFromUrl() {
  const q = new URLSearchParams(location.search);
  const n = parseInt(q.get('seed') || '7', 10);
  return Number.isFinite(n) ? n : 7;
}
