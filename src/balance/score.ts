import type { ContentDB } from '../content/db';
import type { CardDef, Effect, Keyword, Rarity } from '../content/schema';

/**
 * Point-based power estimate. 1 mana ≈ 2 points. See docs/BALANCE.md.
 * It is a guide for authoring, not the final word: simulations decide.
 */

export const RARITY_ALLOWANCE: Record<Rarity, number> = { common: 0, rare: 0.5, epic: 1, legendary: 2 };
export const TOLERANCE = 1.5;

const ENEMY_BOARD = 3;
const FRIENDLY_BOARD = 2.5;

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

function unitStatsValue(def: CardDef) {
  const a = def.attack ?? 0;
  const h = def.health ?? 0;
  return a + h + (def.keywords ?? []).reduce((n, k) => n + keywordValue(k, a), 0) + (def.attunement ?? 0) * 2;
}

export function effectValue(db: ContentDB, e: Effect): number {
  const n = e.amount ?? 0;
  const t = e.target ?? '';
  const count = e.count ?? 1;
  let v = 0;
  switch (e.do) {
    case 'damage': {
      const per: Record<string, number> = {
        'any-character': 1.5,
        'enemy-character': 1.5,
        'enemy-unit': 1.5,
        'any-unit': 1.5,
        'trigger-unit': 1.5,
        'enemy-hero': 0.8,
        'all-enemy-units': 1.5 * ENEMY_BOARD,
        'all-enemy-characters': 1.5 * ENEMY_BOARD + 0.8,
        'all-units': 1.5 * ENEMY_BOARD * 0.9,
        'random-enemy-unit': 1.2 * count,
        'random-enemy-character': 1.0 * count,
        'random-other-enemy-unit': 1.2,
        neighbours: 1.5 * 1.2,
      };
      v = (per[t] ?? 1) * n;
      break;
    }
    case 'heal':
      v = 0.5 * n * (t === 'all-friendly-characters' ? 2 : 1);
      break;
    case 'armor':
      v = 0.7 * n;
      break;
    case 'draw':
      v = 3 * (n || 1);
      break;
    case 'summon': {
      const tok = e.token ? db.cards.get(e.token) : undefined;
      v = (tok ? unitStatsValue(tok) : 2) * count;
      break;
    }
    case 'buff': {
      const a = e.attack ?? 0;
      const h = e.health ?? 0;
      const reach: Record<string, number> = {
        self: 1,
        'friendly-unit': 0.9,
        'all-friendly-units': 0.9 * FRIENDLY_BOARD,
        'all-other-friendly-units': 0.9 * (FRIENDLY_BOARD - 0.5),
        'all-enemy-units': ENEMY_BOARD,
      };
      const r = reach[t] ?? 0.9;
      if (a < 0) v = Math.abs(a) * 0.6 * r;
      else if (e.duration && e.duration !== 'permanent') v = a * 0.4 * r;
      else v = (a + h) * r;
      break;
    }
    case 'giveKeyword':
      v = keywordValue(e.keyword!, 3) * 0.9;
      break;
    case 'freeze':
      v =
        t === 'trigger-unit'
          ? 3.5
          : t === 'all-enemy-units'
            ? 1.5 * ENEMY_BOARD * 0.9
            : t.startsWith('random')
              ? 1.2 * count
              : 1.5;
      break;
    case 'hush':
      v = t === 'all-enemy-units' ? 2 * ENEMY_BOARD * 0.8 : 2;
      break;
    case 'bounce':
      v =
        t === 'all-enemy-units'
          ? 3 * ENEMY_BOARD
          : t === 'trigger-unit'
            ? 4.5
            : t === 'friendly-unit'
              ? 1
              : e.filter?.maxCost !== undefined
                ? 1.5
                : 2.5;
      break;
    case 'destroy':
      v = 8 * (e.filter ? 0.6 : 1);
      break;
    case 'transform':
      v = 7.5;
      break;
    case 'addToHand':
      v = (e.token === 'trigger-card' ? 5 : 2) * count;
      break;
    case 'costModify':
      v = 1.5 * n;
      break;
    case 'counter':
      v = 8;
      break;
    case 'gainMana':
      v = 2 * n;
      break;
  }
  return e.if ? v * 0.6 : v;
}

const TRIGGER_WEIGHT: Record<string, number> = {
  arrive: 1,
  farewell: 0.8,
  dawn: 1.5,
  dusk: 1.5,
  spellsong: 1.5,
};

const sumEffects = (db: ContentDB, list: Effect[]) =>
  list.reduce((n, e) => n + effectValue(db, e) * (e.on ? (TRIGGER_WEIGHT[e.on] ?? 1) : 1), 0);

export function cardScore(db: ContentDB, def: CardDef): number {
  if (def.type === 'unit') return unitStatsValue(def) + sumEffects(db, def.effects);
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
