import { handCard, removeFromHand } from '../actions/common';
import { type Ctx, fail } from '../context';
import { costOf } from '../queries/costs';
import type { Action } from '../types';

export function doSetGlyph(ctx: Ctx, act: Extract<Action, { type: 'setGlyph' }>) {
  const s = ctx.s;
  const pid = s.active;
  const p = s.players[pid];
  const { inst, def } = handCard(ctx, p, act.uid);
  if (def.type !== 'glyph') fail('That is not a glyph');
  if (p.glyphs.length >= ctx.db.rules.maxGlyphs) fail('You already have the maximum number of glyphs');
  if (p.glyphs.some((g) => g.cardId === def.id)) fail('That glyph is already set');
  const cost = costOf(ctx.db, inst);
  if (p.mana < cost) fail('Not enough mana');
  p.mana -= cost;
  removeFromHand(p, inst.uid);
  p.glyphs.push({ uid: inst.uid, cardId: def.id, setTurn: s.turn });
  p.stats.played.push(def.id);
  ctx.ev.push({ t: 'glyphSet', player: pid });
}
