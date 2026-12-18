/** mulberry32: tiny, fast, seedable PRNG. State is a single uint32 kept inside GameState. */
const MULBERRY_INCREMENT = 0x6d2b79f5;
const MULBERRY_SHIFT_FIRST = 15;
const MULBERRY_SHIFT_SECOND = 7;
const MULBERRY_SHIFT_LAST = 14;
const MULBERRY_ODD_MIX = 61;
/** 2^32: turns a uint32 into a float in [0, 1). */
const UINT32_RANGE = 4_294_967_296;

export function nextRandom(state: number): [value: number, next: number] {
  const next = (state + MULBERRY_INCREMENT) >>> 0;
  let mixed = Math.imul(next ^ (next >>> MULBERRY_SHIFT_FIRST), next | 1);
  mixed ^= mixed + Math.imul(mixed ^ (mixed >>> MULBERRY_SHIFT_SECOND), mixed | MULBERRY_ODD_MIX);
  return [((mixed ^ (mixed >>> MULBERRY_SHIFT_LAST)) >>> 0) / UINT32_RANGE, next];
}

/** Mutable helper bound to an object holding `rng`. */
export interface RngHolder {
  rng: number;
}

export function random(holder: RngHolder): number {
  const [value, next] = nextRandom(holder.rng);
  holder.rng = next;
  return value;
}

export function randInt(holder: RngHolder, maxExclusive: number): number {
  return Math.floor(random(holder) * maxExclusive);
}

/** Fisher–Yates shuffle in place. */
export function shuffle<T>(holder: RngHolder, items: T[]): T[] {
  for (let index = items.length - 1; index > 0; index--) {
    const swapWith = randInt(holder, index + 1);
    const current = items[index];
    const other = items[swapWith];
    if (current !== undefined && other !== undefined) {
      items[index] = other;
      items[swapWith] = current;
    }
  }
  return items;
}

export function pickRandom<T>(holder: RngHolder, items: readonly T[]): T | undefined {
  return items.length ? items[randInt(holder, items.length)] : undefined;
}

/** FNV-1a (32-bit) parameters. */
const FNV_OFFSET_BASIS = 2166136261;
const FNV_PRIME = 16777619;

/** A stable uint32 seed from any mix of strings and numbers (FNV-1a). */
export function hashSeed(...parts: (string | number)[]): number {
  let hash = FNV_OFFSET_BASIS;
  for (const char of parts.join('|')) {
    hash ^= char.charCodeAt(0);
    hash = Math.imul(hash, FNV_PRIME);
  }
  return hash >>> 0;
}
