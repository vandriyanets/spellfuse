import type { CardDef, ReactionDef } from '../../content/schema';
import { afterSpells, handCard, removeFromHand, spellEffects, validatePick } from '../actions/common';
import { type Ctx, fail } from '../context';
import { runEffects } from '../effects';
import { canFuse, reactionFor, reactionKeyFor, spellCost, spellFusionCost } from '../queries/costs';
import { cleanup, fireGlyphs } from '../resolution';
import { type Action, other, type PlayerState, type TargetRef } from '../types';
import { resolveReaction } from './reaction';

type CastAction = Omit<Extract<Action, { type: 'castSpell' }>, 'type'>;

/** Checks a fused cast against the Fusion Altar and returns the pair's Reaction. */
function altarReaction(ctx: Ctx, p: PlayerState, def: CardDef, prism?: string): ReactionDef {
  if (p.fusionsThisTurn >= ctx.db.rules.fusionsPerTurn) fail('You already fused this turn');
  const altar = p.altar ?? fail('Cast a spell first to charge the Fusion Altar');
  if (!canFuse(def)) fail(`${def.name} can't be fused`);
  const key = reactionKeyFor(altar.element, def.element);
  return reactionFor(ctx.db, key, prism) ?? fail('Choose a Prism reaction');
}

/**
 * Casts a spell. A plain cast charges the Fusion Altar with it; a cast with `fuse` is the
 * second half of a fusion: it costs `fusionDiscount` less, resolves, then the pair's Reaction fires.
 */
export function doCastSpell(ctx: Ctx, act: CastAction) {
  const s = ctx.s;
  const pid = s.active;
  const p = s.players[pid];
  const { inst, def } = handCard(ctx, p, act.uid);
  if (def.type !== 'spell') fail(def.type === 'glyph' ? 'Glyphs are set, not cast' : 'That is not a spell');
  const reaction = act.fuse ? altarReaction(ctx, p, def, act.prism) : null;
  const cost = reaction ? spellFusionCost(ctx.db, p, inst) : spellCost(ctx.db, p, inst);
  if (p.mana < cost) fail('Not enough mana');
  const effects = spellEffects(def, act.overcharge);
  const target = validatePick(ctx, pid, effects, act.target, 'spell', true);
  let tR: TargetRef | undefined;
  if (reaction) tR = validatePick(ctx, pid, reaction.effects, act.reactionTarget, 'reaction', false);
  p.mana -= cost;
  p.spellDiscount = 0;
  removeFromHand(p, inst.uid);
  if (act.overcharge) p.lockNext += def.overcharge!.lock;
  p.stats.played.push(def.id);
  if (reaction) {
    ctx.ev.push({ t: 'fusion', player: pid, a: p.altar!.cardId, b: def.id, reaction: reaction.id });
    p.fusionsThisTurn++;
    p.stats.fusions++;
    p.altar = null;
  } else {
    ctx.ev.push({ t: 'cast', player: pid, cardId: def.id, overcharge: !!act.overcharge });
  }
  const counter = { countered: false };
  fireGlyphs(ctx, other(pid), 'enemy-spell', { triggerCard: def.id, counter });
  p.graveyard.push(def.id);
  if (counter.countered) {
    // A countered fusion is still spent; a countered plain cast doesn't charge the Altar.
    ctx.ev.push({ t: 'countered', player: pid, cardId: def.id });
    cleanup(ctx);
    return;
  }
  runEffects(ctx, effects, { kind: 'spell', player: pid, cardId: def.id }, target);
  p.spellsThisTurn++;
  cleanup(ctx);
  if (reaction) {
    if (s.phase !== 'main') return;
    resolveReaction(ctx, pid, reaction, tR);
    if (s.phase !== 'main') return;
  } else if (canFuse(def) && p.fusionsThisTurn < ctx.db.rules.fusionsPerTurn) {
    // The latest spell takes the Altar, replacing an older one.
    p.altar = { cardId: def.id, element: def.element };
  }
  afterSpells(ctx, pid, [{ inst, def }]);
}
