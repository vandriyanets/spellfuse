import { afterSpells, handCard, removeFromHand, spellEffects, validatePick } from '../actions/common';
import { type Ctx, fail } from '../context';
import { runEffects } from '../effects';
import { spellCost } from '../queries/costs';
import { cleanup, fireGlyphs } from '../resolution';
import { other, type SpellPlay } from '../types';

export function doCastSpell(ctx: Ctx, act: SpellPlay) {
  const s = ctx.s;
  const pid = s.active;
  const p = s.players[pid];
  const { inst, def } = handCard(ctx, p, act.uid);
  if (def.type !== 'spell') fail(def.type === 'glyph' ? 'Glyphs are set, not cast' : 'That is not a spell');
  const cost = spellCost(ctx.db, p, inst);
  if (p.mana < cost) fail('Not enough mana');
  const effects = spellEffects(def, act.overcharge);
  const target = validatePick(ctx, pid, effects, act.target, 'spell', true);
  p.mana -= cost;
  p.spellDiscount = 0;
  removeFromHand(p, inst.uid);
  if (act.overcharge) p.lockNext += def.overcharge!.lock;
  p.stats.played.push(def.id);
  ctx.ev.push({ t: 'cast', player: pid, cardId: def.id, overcharge: !!act.overcharge });
  const counter = { countered: false };
  fireGlyphs(ctx, other(pid), 'enemy-spell', { triggerCard: def.id, counter });
  p.graveyard.push(def.id);
  if (counter.countered) {
    ctx.ev.push({ t: 'countered', player: pid, cardId: def.id });
    cleanup(ctx);
    return;
  }
  runEffects(ctx, effects, { kind: 'spell', player: pid, cardId: def.id }, target);
  p.spellsThisTurn++;
  cleanup(ctx);
  afterSpells(ctx, pid, [{ inst, def }]);
}
