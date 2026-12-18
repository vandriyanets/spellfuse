import { type Ctx, fail } from '../context';
import { dealDamage } from '../primitives';
import { attackOf, findUnit, sameRef, unitRef } from '../queries/refs';
import { attackTargets, canAttack } from '../queries/targets';
import { cleanup, fireGlyphs } from '../resolution';
import { type Action, other } from '../types';
import { failBlockedAttack } from './common';

export function doAttack(ctx: Ctx, action: Extract<Action, { type: 'attack' }>): void {
  const { state } = ctx;
  const pid = state.active;
  const found = findUnit(state, action.attacker);
  if (!found || found.player !== pid) {
    fail('chooseAttacker');
  }
  const unit = found.unit;
  if (!canAttack(state, unit)) {
    fail(unit.frozen ? 'unitFrozen' : 'cannotAttackYet');
  }
  if (!attackTargets(state, unit).some((target) => sameRef(target, action.target))) {
    failBlockedAttack(ctx, pid);
  }
  unit.attacksLeft--;
  ctx.events.push({ type: 'attack', player: pid, attacker: unit.uid, target: action.target });
  fireGlyphs(ctx, other(pid), 'enemy-attacks', { triggerUnit: unit.uid, triggerCard: unit.cardId });
  cleanup(ctx);
  if (state.phase !== 'main') {
    return;
  }
  const attacker = findUnit(state, unit.uid)?.unit;
  if (!attacker || attacker.frozen) {
    return; // attack cancelled
  }
  if (action.target.kind === 'hero') {
    dealDamage(ctx, action.target, attackOf(attacker), attacker);
  } else {
    const defender = findUnit(state, action.target.uid)?.unit;
    if (!defender) {
      return;
    }
    const damageToDefender = attackOf(attacker);
    const damageToAttacker = attackOf(defender);
    dealDamage(ctx, unitRef(defender), damageToDefender, attacker);
    dealDamage(ctx, unitRef(attacker), damageToAttacker, defender);
  }
  cleanup(ctx);
}
