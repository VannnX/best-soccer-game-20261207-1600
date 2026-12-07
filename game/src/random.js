// A tiny seeded random source, so a match and a screenshot staged from
// the same seed always play out the same way. No Math.random anywhere
// in the world: the shots and the self-test depend on it.
export function createRandom(seed) {
  let s = (seed >>> 0) || 1;
  return {
    next() {
      // xorshift32.
      s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
      s >>>= 0;
      return s / 4294967296;
    },
    range(min, max) {
      return min + this.next() * (max - min);
    },
    pick(list) {
      return list[Math.floor(this.next() * list.length)];
    },
  };
}
