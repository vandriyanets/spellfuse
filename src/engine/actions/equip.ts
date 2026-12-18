import { handCard, removeFromHand, validatePick } from '../actions/common';
import { type Ctx, fail } from '../context';
import { runEffects } from '../effects';
import { costOf } from '../queries/costs';
import { cleanup } from '../resolution';
import type { Action } from '../types';
import { canWield, equipWeapon } from '../weapons';

/** Equip a weapon from hand. Its effects resolve as it is equipped. */
export function doEquip(ctx: Ctx, action: Extract<Action, { type: 'equip' }>): void {
  const pid = ctx.state.active;
  const player = ctx.state.players[pid];
  const { inst, def } = handCard(ctx, player, action.uid);
  if (def.type !== 'weapon') {
    fail('notWeapon');
  }
  if (!canWield(ctx.db, player)) {
    fail('cannotWield');
  }
  const cost = costOf(ctx.db, inst);
  if (player.mana < cost) {
    fail('notEnoughMana');
  }
  const target = validatePick(ctx, {
    pid,
    effects: def.effects,
    target: action.target,
    kind: 'weapon',
    required: false,
  });
  player.mana -= cost;
  removeFromHand(player, inst.uid);
  player.stats.played.push(def.id);
  equipWeapon(ctx, pid, def, { fromHand: true });
  runEffects(ctx, def.effects, { kind: 'weapon', player: pid, cardId: def.id }, target);
  cleanup(ctx);
}
