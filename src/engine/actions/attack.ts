import { type Ctx, fail } from '../context';
import { dealDamage } from '../primitives';
import { atk, findUnit, has, sameRef, unitRef } from '../queries/refs';
import { attackTargets, canAttack } from '../queries/targets';
import { cleanup, fireGlyphs } from '../resolution';
import { type Action, other } from '../types';

export function doAttack(ctx: Ctx, act: Extract<Action, { type: 'attack' }>) {
  const s = ctx.s;
  const pid = s.active;
  const f = findUnit(s, act.attacker);
  if (!f || f.player !== pid) fail('Choose one of your units to attack with');
  const u = f!.unit;
  if (!canAttack(s, u)) fail(u.frozen ? 'That unit is frozen' : 'That unit cannot attack right now');
  if (!attackTargets(s, u).some((t) => sameRef(t, act.target))) {
    fail(
      s.players[other(pid)].board.some((x) => has(x, 'guardian'))
        ? 'You must attack a Guardian first'
        : 'Invalid target',
    );
  }
  u.attacksLeft--;
  ctx.ev.push({ t: 'attack', player: pid, attacker: u.uid, target: act.target });
  fireGlyphs(ctx, other(pid), 'enemy-attacks', { triggerUnit: u.uid, triggerCard: u.cardId });
  cleanup(ctx);
  if (s.phase !== 'main') return;
  const a = findUnit(s, u.uid);
  if (!a || a.unit.frozen) return; // attack cancelled
  const attacker = a.unit;
  if (act.target.kind === 'hero') {
    dealDamage(ctx, act.target, atk(attacker), attacker);
  } else {
    const d = findUnit(s, act.target.uid);
    if (!d) return;
    const defender = d.unit;
    const dmgToDefender = atk(attacker);
    const dmgToAttacker = atk(defender);
    dealDamage(ctx, unitRef(defender), dmgToDefender, attacker);
    dealDamage(ctx, unitRef(attacker), dmgToAttacker, defender);
  }
  cleanup(ctx);
}
