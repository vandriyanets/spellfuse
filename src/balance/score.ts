import type { ContentDB } from '../content/db';
import type { CardDef, Effect } from '../content/schema';
import { budgetFor, TOLERANCE, unitStatsValue, weaponStatsValue } from './budget';
import { effectValue } from './effectValue';

export { budgetFor, keywordValue, RARITY_ALLOWANCE, TOLERANCE } from './budget';
export { effectValue } from './effectValue';

const TRIGGER_WEIGHT: Record<string, number> = {
  arrive: 1,
  farewell: 0.8,
  dawn: 1.5,
  dusk: 1.5,
  spellsong: 1.5,
  // About every other turn on its own, more with Turn the Page.
  season: 1,
};

const sumEffects = (db: ContentDB, list: Effect[]) =>
  list.reduce((n, e) => n + effectValue(db, e) * (e.on ? (TRIGGER_WEIGHT[e.on] ?? 1) : 1), 0);

export function cardScore(db: ContentDB, def: CardDef): number {
  if (def.type === 'unit') return unitStatsValue(def) + sumEffects(db, def.effects);
  if (def.type === 'weapon') return weaponStatsValue(def) + sumEffects(db, def.effects);
  let v = sumEffects(db, def.effects);
  if (def.overcharge)
    v = Math.max(v, sumEffects(db, def.overcharge.effects) - 1.6 * def.overcharge.lock) + 0.5;
  if (def.echo) v += 1.5;
  return v;
}

export interface CardBalance {
  id: string;
  score: number;
  budget: number;
  delta: number;
  ok: boolean;
  note?: string;
}

export function cardBalance(db: ContentDB, def: CardDef): CardBalance {
  const score = Math.round(cardScore(db, def) * 100) / 100;
  const budget = budgetFor(def.cost, def.rarity);
  const delta = Math.round((score - budget) * 100) / 100;
  return {
    id: def.id,
    score,
    budget,
    delta,
    ok: Math.abs(delta) <= TOLERANCE || !!def.balance,
    note: def.balance?.note,
  };
}
