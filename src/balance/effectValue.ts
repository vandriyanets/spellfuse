import type { ContentDB } from '../content/db';
import { type Effect, type EffectAction, TRIGGER_CARD } from '../content/schema';
import { keywordValue, unitStatsValue, weaponStatsValue } from './budget';
import { bounceValue, freezeValue, hushValue } from './controlValue';
import {
  BOARD_ESTIMATE,
  BUFF_WEIGHT,
  CARD_WEIGHT,
  CONDITIONAL_FACTOR,
  CONTROL_WEIGHT,
  DAMAGE_WEIGHT,
  SEASON_WEIGHT,
  SUPPORT_WEIGHT,
} from './weights';

/** What an effect's value depends on, read once from the effect. */
interface Valued {
  db: ContentDB;
  effect: Effect;
  /** The effect's amount (0 when absent). */
  amount: number;
  target: string;
  count: number;
}

type Valuer = (valued: Valued) => number;

function damagePerPoint(target: string, count: number): number {
  const { chosen, enemyHero, randomUnit, randomCharacter, allUnitsShare, neighbourCount } = DAMAGE_WEIGHT;
  const perTarget: Record<string, number> = {
    'any-character': chosen,
    'enemy-character': chosen,
    'enemy-unit': chosen,
    'any-unit': chosen,
    'trigger-unit': chosen,
    'enemy-hero': enemyHero,
    'all-enemy-units': chosen * BOARD_ESTIMATE.enemy,
    'all-enemy-characters': chosen * BOARD_ESTIMATE.enemy + enemyHero,
    'all-units': chosen * BOARD_ESTIMATE.enemy * allUnitsShare,
    'random-enemy-unit': randomUnit * count,
    'random-enemy-character': randomCharacter * count,
    'random-other-enemy-unit': randomUnit,
    neighbours: chosen * neighbourCount,
  };
  return perTarget[target] ?? DAMAGE_WEIGHT.fallback;
}

function buffValue({ effect, target }: Valued): number {
  const attack = effect.attack ?? 0;
  const health = effect.health ?? 0;
  const { friendly, enemy, othersLess } = BOARD_ESTIMATE;
  const reachByTarget: Record<string, number> = {
    self: 1,
    'friendly-unit': BUFF_WEIGHT.chosenReach,
    'all-friendly-units': BUFF_WEIGHT.chosenReach * friendly,
    'all-other-friendly-units': BUFF_WEIGHT.chosenReach * (friendly - othersLess),
    'all-enemy-units': enemy,
  };
  const reach = reachByTarget[target] ?? BUFF_WEIGHT.chosenReach;
  if (attack < 0) {
    return Math.abs(attack) * BUFF_WEIGHT.debuffPerAttack * reach;
  }
  if (effect.duration && effect.duration !== 'permanent') {
    return attack * BUFF_WEIGHT.temporaryPerAttack * reach;
  }
  return (attack + health) * reach;
}

function giveKeywordValue({ effect, target }: Valued): number {
  if (!effect.keyword) {
    return 0;
  }
  const { friendly, othersLess } = BOARD_ESTIMATE;
  const reachByTarget: Record<string, number> = {
    'all-friendly-units': friendly,
    'all-other-friendly-units': friendly - othersLess,
  };
  const keyword = keywordValue(effect.keyword, BUFF_WEIGHT.keywordAttack);
  return keyword * BUFF_WEIGHT.chosenReach * (reachByTarget[target] ?? 1);
}

const tokenDef = ({ db, effect }: Valued) => (effect.token ? db.cards.get(effect.token) : undefined);

const VALUERS: Record<EffectAction, Valuer> = {
  damage: ({ amount, target, count }) => damagePerPoint(target, count) * amount,
  heal: ({ amount, target }) => {
    const reach = target === 'all-friendly-characters' ? SUPPORT_WEIGHT.healEveryoneFactor : 1;
    return SUPPORT_WEIGHT.healPerPoint * amount * reach;
  },
  armor: ({ amount }) => SUPPORT_WEIGHT.armorPerPoint * amount,
  draw: ({ amount }) => SUPPORT_WEIGHT.cardDrawn * (amount || 1),
  summon: (valued) => {
    const token = tokenDef(valued);
    return (token ? unitStatsValue(token) : SUPPORT_WEIGHT.unknownToken) * valued.count;
  },
  buff: buffValue,
  giveKeyword: giveKeywordValue,
  freeze: freezeValue,
  hush: hushValue,
  bounce: bounceValue,
  destroy: ({ effect }) =>
    CONTROL_WEIGHT.destroy * (effect.filter ? CONTROL_WEIGHT.filteredDestroyFactor : 1),
  transform: () => CONTROL_WEIGHT.transform,
  addToHand: ({ effect, count }) =>
    (effect.token === TRIGGER_CARD ? CARD_WEIGHT.copyTriggerCard : CARD_WEIGHT.addTokenCard) * count,
  costModify: ({ amount }) => SUPPORT_WEIGHT.discountPerMana * amount,
  counter: () => CONTROL_WEIGHT.counter,
  gainMana: ({ amount }) => SUPPORT_WEIGHT.manaGained * amount,
  equip: (valued) => {
    const weapon = tokenDef(valued);
    return weapon ? weaponStatsValue(weapon) : CARD_WEIGHT.unknownWeapon;
  },
  buffWeapon: ({ effect }) =>
    CARD_WEIGHT.weaponBuffPerPoint * ((effect.attack ?? 0) + (effect.durability ?? 0)),
  advanceSeason: ({ amount }) => SEASON_WEIGHT.advancePerStep * (amount || 1),
  setSeason: () => SEASON_WEIGHT.setSeason,
  holdSeason: ({ amount }) => SEASON_WEIGHT.holdPerTurn * (amount || 1),
  seasonGift: () => SEASON_WEIGHT.gift,
};

/** Points for one effect (before trigger weights). */
export function effectValue(db: ContentDB, effect: Effect): number {
  const valued: Valued = {
    db,
    effect,
    amount: effect.amount ?? 0,
    target: effect.target ?? '',
    count: effect.count ?? 1,
  };
  const value = VALUERS[effect.do](valued);
  return effect.if ? value * CONDITIONAL_FACTOR : value;
}
