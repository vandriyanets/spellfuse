import type { Ctx } from '../context';
import { freezeUnit } from '../primitives';
import type { Unit } from '../types';
import { addKeyword, bounceUnit, hushUnit, transformUnit } from '../unitOps';
import type { EffectHandler, EffectHandlers } from './types';

/** A handler that applies `change` to every unit the effect targets. */
const forEachUnit =
  (change: (ctx: Ctx, unit: Unit) => void): EffectHandler =>
  (ctx, { units }) => {
    for (const unit of units()) {
      change(ctx, unit);
    }
  };

const buff: EffectHandler = (ctx, { effect, source, units }) => {
  const attack = effect.attack ?? 0;
  const health = effect.health ?? 0;
  const duration = effect.duration ?? 'permanent';
  for (const unit of units()) {
    if (duration === 'permanent') {
      unit.attack += attack;
      unit.maxHealth += health;
      unit.health += health;
    } else if (attack) {
      const expires = duration === 'turn' ? 'end-of-turn' : 'start-of';
      unit.mods.push({ attack, expires, player: source.player });
    }
    const healthGained = duration === 'permanent' ? health : 0;
    ctx.events.push({ type: 'buff', unit: unit.uid, attack, health: healthGained });
  }
};

const giveKeyword: EffectHandler = (ctx, { effect, units }) => {
  const keyword = effect.keyword;
  if (!keyword) {
    return;
  }
  for (const unit of units()) {
    addKeyword(unit, keyword);
    ctx.events.push({ type: 'buff', unit: unit.uid, attack: 0, health: 0 });
  }
};

const transform: EffectHandler = (ctx, { effect, units }) => {
  const token = effect.token;
  if (!token) {
    return;
  }
  for (const unit of units()) {
    transformUnit(ctx, unit, token);
  }
};

export type UnitEffectAction =
  | 'buff'
  | 'giveKeyword'
  | 'freeze'
  | 'hush'
  | 'bounce'
  | 'destroy'
  | 'transform';

/** Effects that change the units they target. */
export const UNIT_EFFECTS: Pick<EffectHandlers, UnitEffectAction> = {
  buff,
  giveKeyword,
  transform,
  freeze: forEachUnit(freezeUnit),
  hush: forEachUnit(hushUnit),
  bounce: forEachUnit(bounceUnit),
  destroy: (_ctx, { units }) => {
    for (const unit of units()) {
      unit.health = 0;
    }
  },
};
