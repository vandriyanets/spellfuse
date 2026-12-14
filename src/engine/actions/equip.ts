import { handCard, removeFromHand, validatePick } from '../actions/common';
import { type Ctx, fail } from '../context';
import { runEffects } from '../effects';
import { costOf } from '../queries/costs';
import { cleanup } from '../resolution';
import type { Action } from '../types';
import { canWield, equipWeapon } from '../weapons';

/** Equip a weapon from hand. Its effects resolve as it is equipped. */
export function doEquip(ctx: Ctx, act: Extract<Action, { type: 'equip' }>) {
  const s = ctx.s;
  const pid = s.active;
  const p = s.players[pid];
  const { inst, def } = handCard(ctx, p, act.uid);
  if (def.type !== 'weapon') fail('That is not a weapon');
  if (!canWield(ctx.db, p)) fail('Your mage cannot wield weapons');
  const cost = costOf(ctx.db, inst);
  if (p.mana < cost) fail('Not enough mana');
  const target = validatePick(ctx, pid, def.effects, act.target, 'weapon', false);
  p.mana -= cost;
  removeFromHand(p, inst.uid);
  p.stats.played.push(def.id);
  equipWeapon(ctx, pid, def, true);
  runEffects(ctx, def.effects, { kind: 'weapon', player: pid, cardId: def.id }, target);
  cleanup(ctx);
}
