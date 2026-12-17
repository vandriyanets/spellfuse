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
    // A 1/1 Spiderling later; simulation showed both are worth far less than their paper value.
    case 'cocoon':
      return COCOON_VALUE;
    case 'web':
      return attack > 0 ? 0.4 : 0;
    // The card comes back to hand next Spring (up to 8 turns later), and only for the keeper of the Wheel.
    case 'perennial':
      return PERENNIAL_VALUE;
  }
}

/**
 * A Cocoon is a Farewell that summons a 1/1 Web Spiderling. On paper that is 0.8 × its score;
 * simulation (docs/BALANCE.md) put it at about half that: the Spiderling rarely trades up.
 */
export const COCOON_VALUE = 1.2;

/** First guess, to be checked by simulation once Harvest cards exist. */
export const PERENNIAL_VALUE = 1.5;

/**
 * Points for a weapon: every swing is worth ~0.6 of its Attack, because units hit back.
 * Lifebond heals for each swing; Ranged gets past Guardians.
 */
export function weaponStatsValue(def: CardDef) {
  const swings = (def.attack ?? 0) * (def.durability ?? 0);
  const kws = def.keywords ?? [];
  return 0.6 * swings + (kws.includes('lifebond') ? 0.25 * swings : 0) + (kws.includes('ranged') ? 1 : 0);
}

/** Points for a unit's printed stats, keywords and Attunement. */
export function unitStatsValue(def: CardDef) {
  const a = def.attack ?? 0;
  const h = def.health ?? 0;
  return a + h + (def.keywords ?? []).reduce((n, k) => n + keywordValue(k, a), 0) + (def.attunement ?? 0) * 2;
}
