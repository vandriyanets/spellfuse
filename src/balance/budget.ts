import type { CardDef, Keyword, Rarity } from '../content/schema';

/**
 * Point-based power estimate. 1 mana ≈ 2 points. See docs/BALANCE.md.
 * It is a guide for authoring, not the final word: simulations decide.
 */

export const RARITY_ALLOWANCE: Record<Rarity, number> = { common: 0, rare: 0.5, epic: 1, legendary: 2 };
export const TOLERANCE = 1.5;

/** Expected number of enemy units hit by area effects. */
export const ENEMY_BOARD = 3;
export const FRIENDLY_BOARD = 2.5;

export function budgetFor(cost: number, rarity: Rarity) {
  const base = cost === 0 ? 1 : cost <= 6 ? 2 * cost + 1 : 2 * cost;
  return base + RARITY_ALLOWANCE[rarity];
}

export function keywordValue(k: Keyword, attack: number) {
  switch (k) {
    case 'guardian':
      return 1;
    case 'swift':
      return 0.35 * attack + 0.25;
    case 'ranged':
      return 1;
    case 'barrier':
      return 0.5 * attack + 1;
    case 'lifebond':
      return 0.5 * attack;
    case 'elusive':
      return 1;
  }
}

/** Points for a unit's printed stats, keywords and Attunement. */
export function unitStatsValue(def: CardDef) {
  const a = def.attack ?? 0;
  const h = def.health ?? 0;
  return a + h + (def.keywords ?? []).reduce((n, k) => n + keywordValue(k, a), 0) + (def.attunement ?? 0) * 2;
}
