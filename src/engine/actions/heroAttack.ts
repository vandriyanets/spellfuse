import { type Ctx, fail } from '../context';
import { dealDamage, heal } from '../primitives';
import { attackOf, findUnit, heroRef, sameRef, unitRef } from '../queries/refs';
import { canHeroAttack, heroAttackTargets } from '../queries/targets';
import { cleanup } from '../resolution';
import type { Action } from '../types';
import { breakWeapon } from '../weapons';
import { failBlockedAttack } from './common';

/**
 * The hero swings their weapon. A unit hits back (armor absorbs it first). Each swing costs 1 Durability.
 * "When an enemy unit attacks" glyphs don't fire: a hero isn't a unit.
 */
export function doHeroAttack(ctx: Ctx, action: Extract<Action, { type: 'heroAttack' }>): void {
  const { state } = ctx;
  const pid = state.active;
  const player = state.players[pid];
  const weapon = player.weapon;
  if (!weapon || !canHeroAttack(state, pid)) {
    fail(weapon ? 'heroAttacked' : 'needWeapon');
  }
  if (!heroAttackTargets(state, pid).some((target) => sameRef(target, action.target))) {
    failBlockedAttack(ctx, pid);
  }
  player.heroAttacksLeft--;
  player.stats.heroAttacks++;
  ctx.events.push({ type: 'heroAttack', player: pid, target: action.target });
  const defender = action.target.kind === 'unit' ? findUnit(state, action.target.uid)?.unit : undefined;
  const hitBack = defender ? attackOf(defender) : 0;
  const dealt = dealDamage(ctx, defender ? unitRef(defender) : action.target, weapon.attack);
  if (weapon.keywords.includes('lifebond')) {
    heal(ctx, heroRef(pid), dealt);
  }
  if (defender) {
    dealDamage(ctx, heroRef(pid), hitBack, defender);
  }
  weapon.durability--;
  if (player.weapon === weapon && weapon.durability <= 0) {
    breakWeapon(ctx, pid);
  }
  cleanup(ctx);
}
