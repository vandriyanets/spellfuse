/** mulberry32: tiny, fast, seedable PRNG. State is a single uint32 kept inside GameState. */
export function nextRandom(state: number): [value: number, next: number] {
  let t = (state + 0x6d2b79f5) >>> 0;
  const next = t;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, next];
}

/** Mutable helper bound to an object holding `rng`. */
export interface RngHolder {
  rng: number;
}

export function random(h: RngHolder): number {
  const [v, n] = nextRandom(h.rng);
  h.rng = n;
  return v;
}

export function randInt(h: RngHolder, maxExclusive: number): number {
  return Math.floor(random(h) * maxExclusive);
}

export function shuffle<T>(h: RngHolder, arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = randInt(h, i + 1);
    [arr[i], arr[j]] = [arr[j]!, arr[i]!];
  }
  return arr;
}

export function pickRandom<T>(h: RngHolder, arr: readonly T[]): T | undefined {
  return arr.length ? arr[randInt(h, arr.length)] : undefined;
}

export function hashSeed(...parts: (string | number)[]): number {
  let h = 2166136261;
  for (const p of parts.join('|')) {
    h ^= p.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
