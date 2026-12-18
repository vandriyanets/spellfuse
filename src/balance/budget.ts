import type { CardDef, Keyword, Rarity } from '../content/schema';
import { BUDGET, KEYWORD_WEIGHT, WEAPON_WEIGHT } from './weights';

/**
 * Point-based power estimate. 1 mana ≈ 2 points. See docs/BALANCE.md.
 * It is a guide for authoring, not the final word: simulations decide.
 */

export const RARITY_ALLOWANCE: Record<Rarity, number> = { common: 0, rare: 0.5, epic: 1, legendary: 2 };
export const TOLERANCE = BUDGET.tolerance;

function baseBudget(cost: number): number {
  if (cost === 0) {
    return BUDGET.freeCard;
  }
  const points = BUDGET.pointsPerMana * cost;
  return cost <= BUDGET.smallCardMaxCost ? points + BUDGET.smallCardBonus : points;
}

export function budgetFor(cost: number, rarity: Rarity): number {
  return baseBudget(cost) + RARITY_ALLOWANCE[rarity];
}

export function keywordValue(keyword: Keyword, attack: number): number {
  switch (keyword) {
    case 'guardian':
      return KEYWORD_WEIGHT.guardian;
    case 'swift':
      return KEYWORD_WEIGHT.swiftPerAttack * attack + KEYWORD_WEIGHT.swiftBase;
    case 'ranged':
      return KEYWORD_WEIGHT.ranged;
    case 'barrier':
      return KEYWORD_WEIGHT.barrierPerAttack * attack + KEYWORD_WEIGHT.barrierBase;
    case 'lifebond':
      return KEYWORD_WEIGHT.lifebondPerAttack * attack;
    case 'elusive':
      return KEYWORD_WEIGHT.elusive;
    case 'cocoon':
      return KEYWORD_WEIGHT.cocoon;
    case 'web':
      return attack > 0 ? KEYWORD_WEIGHT.web : 0;
    // The card comes back to hand next Spring (up to 8 turns later), and only for the keeper of the Wheel.
    case 'perennial':
      return KEYWORD_WEIGHT.perennial;
  }
}

/** Points for a weapon: swings are worth less than their Attack because units hit back. */
export function weaponStatsValue(def: CardDef): number {
  const swings = (def.attack ?? 0) * (def.durability ?? 0);
  const keywords = def.keywords ?? [];
  const lifebond = keywords.includes('lifebond') ? WEAPON_WEIGHT.lifebondPerSwingPoint * swings : 0;
  const ranged = keywords.includes('ranged') ? WEAPON_WEIGHT.ranged : 0;
  return WEAPON_WEIGHT.perSwingPoint * swings + lifebond + ranged;
}

/** Points for a unit's printed stats, keywords and Attunement. */
export function unitStatsValue(def: CardDef): number {
  const attack = def.attack ?? 0;
  const health = def.health ?? 0;
  const keywords = (def.keywords ?? []).reduce((total, keyword) => total + keywordValue(keyword, attack), 0);
  return attack + health + keywords + (def.attunement ?? 0) * KEYWORD_WEIGHT.attunement;
}
