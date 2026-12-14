// random.js — one seeded stream for the whole mountain.
// Every region, quest, enemy and rock comes from the seed, so a seed
// always builds the same pass and a run can be shared as one word.

export function hashSeed(text) {
  let h = 2166136261 >>> 0;
  const s = String(text);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function makeRng(seedText) {
  let a = hashSeed(seedText) || 1;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    chance: (p) => next() < p,
    shuffle(arr) {
      const out = arr.slice();
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    },
  };
}

// A short pronounceable seed word, for when the player asks for a new call.
export function seedWord(rng) {
  const a = ['ash', 'pine', 'wolf', 'snow', 'iron', 'mist', 'hawk', 'stone', 'ember', 'frost'];
  const b = ['call', 'pass', 'peak', 'song', 'trail', 'gate', 'wind', 'bell', 'path', 'howl'];
  return rng.pick(a) + '-' + rng.pick(b) + '-' + rng.int(10, 99);
}
