import { type Ctx, fail } from '../context';
import { dealDamage, heal } from '../primitives';
import { atk, findUnit, has, heroRef, sameRef, unitRef } from '../queries/refs';
import { canHeroAttack, heroAttackTargets } from '../queries/targets';
import { cleanup } from '../resolution';
import { type Action, other } from '../types';
import { breakWeapon } from '../weapons';

/**
 * The hero swings their weapon. A unit hits back (armor absorbs it first). Each swing costs 1 Durability.
 * "When an enemy unit attacks" glyphs don't fire: a hero isn't a unit.
 */
export function doHeroAttack(ctx: Ctx, act: Extract<Action, { type: 'heroAttack' }>) {
  const s = ctx.s;
  const pid = s.active;
  const p = s.players[pid];
  if (!canHeroAttack(s, pid)) {
    fail(p.weapon ? 'Your hero cannot attack again this turn' : 'Your hero needs a weapon to attack');
  }
  if (!heroAttackTargets(s, pid).some((t) => sameRef(t, act.target))) {
    fail(
      s.players[other(pid)].board.some((x) => has(x, 'guardian'))
        ? 'You must attack a Guardian first'
        : 'Invalid target',
    );
  }
  const w = p.weapon!;
  p.heroAttacksLeft--;
  p.stats.heroAttacks++;
  ctx.ev.push({ t: 'heroAttack', player: pid, target: act.target });
  const defender = act.target.kind === 'unit' ? findUnit(s, act.target.uid)?.unit : undefined;
  const hitBack = defender ? atk(defender) : 0;
  const dealt = dealDamage(ctx, defender ? unitRef(defender) : act.target, w.attack);
  if (w.keywords.includes('lifebond')) heal(ctx, heroRef(pid), dealt);
  if (defender) dealDamage(ctx, heroRef(pid), hitBack, defender);
  w.durability--;
  if (p.weapon === w && w.durability <= 0) breakWeapon(ctx, pid);
  cleanup(ctx);
}
