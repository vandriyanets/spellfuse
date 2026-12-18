import { TRIGGER_CARD } from '../../content/schema';
import { cardDef } from '../context';
import { addCardToHand, dealDamage, drawCards, heal, summon } from '../primitives';
import { findUnit } from '../queries/refs';
import { advanceSeason, holdSeason, runGift, setSeason } from '../seasons';
import { HIDDEN } from '../types';
import { buffWeapon, equipWeapon } from '../weapons';
import type { EffectHandler, EffectHandlers } from './types';
import type { UnitEffectAction } from './unitEffects';

const damage: EffectHandler = (ctx, run) => {
  const { effect, source } = run;
  const sourceUnit = source.kind === 'unit' ? findUnit(ctx.state, source.unitUid)?.unit : undefined;
  const amount = (effect.amount ?? 0) + run.spellBonus + run.seasonDamage;
  for (const target of run.targets) {
    dealDamage(ctx, target, amount, sourceUnit);
  }
};

const armor: EffectHandler = (ctx, { effect, source, targets }) => {
  const first = targets[0];
  const pid = first?.kind === 'hero' ? first.player : source.player;
  const amount = effect.amount ?? 0;
  ctx.state.players[pid].armor += amount;
  ctx.events.push({ type: 'armor', player: pid, amount });
};

const summonTokens: EffectHandler = (ctx, { effect, source }) => {
  const token = effect.token;
  if (!token) {
    return;
  }
  for (let summoned = 0; summoned < (effect.count ?? 1); summoned++) {
    summon(ctx, source.player, token, source);
  }
};

const addToHand: EffectHandler = (ctx, { effect, source }) => {
  const cardId = effect.token === TRIGGER_CARD ? source.triggerCard : effect.token;
  if (!cardId || cardId === HIDDEN) {
    return;
  }
  for (let added = 0; added < (effect.count ?? 1); added++) {
    addCardToHand(ctx, source.player, cardId);
  }
};

const gainMana: EffectHandler = (ctx, { effect, source }) => {
  const amount = effect.amount ?? 0;
  ctx.state.players[source.player].mana += amount;
  ctx.events.push({ type: 'mana', player: source.player, amount });
};

const equip: EffectHandler = (ctx, { effect, source }) => {
  const def = cardDef(ctx, effect.token ?? '');
  if (def) {
    equipWeapon(ctx, source.player, def);
  }
};

/** Effects on heroes, hands, mana, weapons and the Wheel of the Year. An `amount` of 0 means 1 where noted. */
export const PLAYER_EFFECTS: Omit<EffectHandlers, UnitEffectAction> = {
  damage,
  armor,
  summon: summonTokens,
  addToHand,
  gainMana,
  equip,
  heal: (ctx, { effect, targets, spellBonus }) => {
    for (const target of targets) {
      heal(ctx, target, (effect.amount ?? 0) + spellBonus);
    }
  },
  draw: (ctx, { effect, source }) => drawCards(ctx, source.player, effect.amount || 1),
  costModify: (ctx, { effect, source }) => {
    ctx.state.players[source.player].spellDiscount += effect.amount ?? 0;
  },
  counter: (_ctx, { source }) => {
    if (source.counter) {
      source.counter.countered = true;
    }
  },
  buffWeapon: (ctx, { effect, source }) =>
    buffWeapon(ctx, source.player, { attack: effect.attack ?? 0, durability: effect.durability ?? 0 }),
  advanceSeason: (ctx, { effect, source }) => advanceSeason(ctx, source.player, effect.amount || 1),
  setSeason: (ctx, { effect, source }) => {
    if (effect.season) {
      setSeason(ctx, source.player, effect.season);
    }
  },
  holdSeason: (ctx, { effect, source }) => holdSeason(ctx, source.player, effect.amount || 1),
  seasonGift: (ctx, { source }) => runGift(ctx, source.player),
};
