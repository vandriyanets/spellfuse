import type { Keyword } from '../content/schema';
import { alive, attackOf } from '../engine';
import type { PlayerState, Unit } from '../engine/types';
import {
  DEFAULT_AGGRESSION,
  DEFAULT_CARD_VALUE,
  HERO_HEALTH_WEIGHT,
  KEYWORD_WEIGHT,
  UNIT_WEIGHT,
  WEAPON_WEIGHT,
} from './weights';

/** What the AI thinks units, heroes and weapons on the table are worth. */

export interface Persona {
  /** Weight on the enemy hero's health: >1 plays more aggressively. */
  aggression: number;
  /** Weight on cards in hand. */
  cardValue: number;
}

/** `SF_AGGRESSION=1.2 pnpm sim` tries a different default aggression. */
function aggressionFromEnv(): number {
  const parsed = Number(globalThis.process?.env?.SF_AGGRESSION ?? DEFAULT_AGGRESSION);
  return Number.isFinite(parsed) ? parsed : DEFAULT_AGGRESSION;
}

export const DEFAULT_PERSONA: Persona = {
  aggression: aggressionFromEnv(),
  cardValue: DEFAULT_CARD_VALUE,
};

const KEYWORD_VALUE: Partial<Record<Keyword, (attack: number) => number>> = {
  guardian: () => KEYWORD_WEIGHT.guardian,
  barrier: (attack) => KEYWORD_WEIGHT.barrierPerAttack * attack + KEYWORD_WEIGHT.barrierBase,
  lifebond: (attack) => KEYWORD_WEIGHT.lifebondPerAttack * attack,
  ranged: () => KEYWORD_WEIGHT.ranged,
  elusive: () => KEYWORD_WEIGHT.elusive,
  cocoon: () => KEYWORD_WEIGHT.cocoon,
  web: (attack) => (attack > 0 ? KEYWORD_WEIGHT.web : 0),
};

const REPEATING_TRIGGERS = new Set(['dawn', 'dusk', 'spellsong']);

export function unitValue(unit: Unit): number {
  if (!alive(unit)) {
    return 0;
  }
  const attack = attackOf(unit);
  const health = unit.health;
  let value =
    UNIT_WEIGHT.attack * attack +
    UNIT_WEIGHT.health * health +
    UNIT_WEIGHT.sturdiness * Math.min(attack, health);
  for (const keyword of unit.keywords) {
    value += KEYWORD_VALUE[keyword]?.(attack) ?? 0;
  }
  value += unit.attunement * UNIT_WEIGHT.attunement;
  if (unit.effects.some((effect) => effect.on && REPEATING_TRIGGERS.has(effect.on))) {
    value += UNIT_WEIGHT.repeatingTrigger;
  }
  if (unit.frozen) {
    value -= UNIT_WEIGHT.frozenPerAttack * attack;
  }
  return value;
}

export function heroValue(player: PlayerState): number {
  if (player.health <= 0) {
    return HERO_HEALTH_WEIGHT.dead;
  }
  const { firstTierEnd, firstTierPerPoint, secondTierEnd, secondTierPerPoint, restPerPoint } =
    HERO_HEALTH_WEIGHT;
  const effective = player.health + player.armor;
  const secondTier = Math.min(Math.max(effective - firstTierEnd, 0), secondTierEnd - firstTierEnd);
  return (
    firstTierPerPoint * Math.min(effective, firstTierEnd) +
    secondTierPerPoint * secondTier +
    restPerPoint * Math.max(effective - secondTierEnd, 0)
  );
}

/** A held weapon: each remaining swing is worth most of its Attack (units hit back). */
export function weaponValue(player: PlayerState): number {
  const weapon = player.weapon;
  if (!weapon) {
    return 0;
  }
  const lifebond = weapon.keywords.includes('lifebond') ? WEAPON_WEIGHT.lifebondPerSwingPoint : 0;
  const ranged = weapon.keywords.includes('ranged') ? WEAPON_WEIGHT.rangedPerSwingPoint : 0;
  const swings = Math.min(weapon.durability, WEAPON_WEIGHT.maxCountedSwings);
  const keywordBonus = lifebond + ranged;
  return (WEAPON_WEIGHT.perSwingPoint + keywordBonus) * Math.max(0, weapon.attack) * swings;
}
