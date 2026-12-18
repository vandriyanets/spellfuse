import type { ContentDB } from '../content/db';
import type { CardDef, Effect } from '../content/schema';
import { budgetFor, TOLERANCE, unitStatsValue, weaponStatsValue } from './budget';
import { effectValue } from './effectValue';
import { SCORE_PRECISION, SPELL_WEIGHT, TRIGGER_WEIGHT } from './weights';

export { budgetFor, keywordValue, RARITY_ALLOWANCE, TOLERANCE } from './budget';
export { effectValue } from './effectValue';

const sumEffects = (db: ContentDB, effects: Effect[]): number =>
  effects.reduce((total, effect) => {
    const triggerWeight = effect.on ? (TRIGGER_WEIGHT[effect.on] ?? 1) : 1;
    return total + effectValue(db, effect) * triggerWeight;
  }, 0);

function spellScore(db: ContentDB, def: CardDef): number {
  let score = sumEffects(db, def.effects);
  if (def.overcharge) {
    const overcharged =
      sumEffects(db, def.overcharge.effects) - SPELL_WEIGHT.overchargeLockPerMana * def.overcharge.lock;
    score = Math.max(score, overcharged) + SPELL_WEIGHT.overchargeChoice;
  }
  if (def.echo) {
    score += SPELL_WEIGHT.echo;
  }
  return score;
}

export function cardScore(db: ContentDB, def: CardDef): number {
  if (def.type === 'unit') {
    return unitStatsValue(def) + sumEffects(db, def.effects);
  }
  if (def.type === 'weapon') {
    return weaponStatsValue(def) + sumEffects(db, def.effects);
  }
  return spellScore(db, def);
}

export interface CardBalance {
  id: string;
  score: number;
  budget: number;
  delta: number;
  ok: boolean;
  note?: string;
}

const rounded = (value: number): number => Math.round(value * SCORE_PRECISION) / SCORE_PRECISION;

export function cardBalance(db: ContentDB, def: CardDef): CardBalance {
  const score = rounded(cardScore(db, def));
  const budget = budgetFor(def.cost, def.rarity);
  const delta = rounded(score - budget);
  return {
    id: def.id,
    score,
    budget,
    delta,
    ok: Math.abs(delta) <= TOLERANCE || !!def.balance,
    note: def.balance?.note,
  };
}
