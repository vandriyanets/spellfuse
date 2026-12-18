import { handCard, removeFromHand } from '../actions/common';
import { type Ctx, fail } from '../context';
import { costOf } from '../queries/costs';
import type { Action } from '../types';

export function doSetGlyph(ctx: Ctx, action: Extract<Action, { type: 'setGlyph' }>): void {
  const { state } = ctx;
  const pid = state.active;
  const player = state.players[pid];
  const { inst, def } = handCard(ctx, player, action.uid);
  if (def.type !== 'glyph') {
    fail('notGlyph');
  }
  if (player.glyphs.length >= ctx.db.rules.maxGlyphs) {
    fail('glyphsFull');
  }
  if (player.glyphs.some((glyph) => glyph.cardId === def.id)) {
    fail('glyphAlreadySet');
  }
  const cost = costOf(ctx.db, inst);
  if (player.mana < cost) {
    fail('notEnoughMana');
  }
  player.mana -= cost;
  removeFromHand(player, inst.uid);
  player.glyphs.push({ uid: inst.uid, cardId: def.id, setTurn: state.turn });
  player.stats.played.push(def.id);
  ctx.events.push({ type: 'glyphSet', player: pid });
}
