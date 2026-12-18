import { handCard, removeFromHand, validatePick } from '../actions/common';
import { type Ctx, fail } from '../context';
import { runEffects, unitSource } from '../effects';
import { makeUnit } from '../primitives';
import { costOf } from '../queries/costs';
import { findUnit } from '../queries/refs';
import { cleanup, fireGlyphs } from '../resolution';
import { blessing } from '../seasons';
import { type Action, other } from '../types';

export function doPlayUnit(ctx: Ctx, action: Extract<Action, { type: 'playUnit' }>): void {
  const { state } = ctx;
  const pid = state.active;
  const player = state.players[pid];
  const { inst, def } = handCard(ctx, player, action.uid);
  if (def.type !== 'unit') {
    fail('notUnit');
  }
  if (player.board.length >= ctx.db.rules.boardSize) {
    fail('boardFull');
  }
  const cost = costOf(ctx.db, inst);
  if (player.mana < cost) {
    fail('notEnoughMana');
  }
  const arrive = def.effects.filter((effect) => effect.on === 'arrive');
  const target = validatePick(ctx, {
    pid,
    effects: arrive,
    target: action.target,
    kind: 'unit',
    required: false,
  });
  player.mana -= cost;
  removeFromHand(player, inst.uid);
  const unit = makeUnit(ctx, def, pid);
  const springHealth = blessing(ctx, pid)?.unitHealth ?? 0;
  unit.health += springHealth;
  unit.maxHealth += springHealth;
  const slot = Math.max(0, Math.min(action.slot ?? player.board.length, player.board.length));
  player.board.splice(slot, 0, unit);
  player.stats.played.push(def.id);
  ctx.events.push({ type: 'play', player: pid, cardId: def.id, uid: unit.uid });
  if (springHealth) {
    ctx.events.push({ type: 'buff', unit: unit.uid, attack: 0, health: springHealth });
  }
  runEffects(ctx, arrive, unitSource(unit), target);
  cleanup(ctx);
  if (findUnit(state, unit.uid)) {
    fireGlyphs(ctx, other(pid), 'enemy-unit-played', { triggerUnit: unit.uid, triggerCard: def.id });
    cleanup(ctx);
  }
}
