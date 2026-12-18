import type { CardDef, ReactionDef } from '../../content/schema';
import { afterSpells, handCard, removeFromHand, spellEffects, validatePick } from '../actions/common';
import { type Ctx, fail } from '../context';
import { runEffects } from '../effects';
import { canFuse, reactionFor, reactionKeyFor, spellCost, spellFusionCost } from '../queries/costs';
import { cleanup } from '../resolution';
import type { Action, PlayerState, TargetRef } from '../types';
import { resolveReaction } from './reaction';
import { lockOvercharge, recordFusion, wasCountered } from './spellCommon';

type CastAction = Omit<Extract<Action, { type: 'castSpell' }>, 'type'>;

interface AltarFusion {
  altarCardId: string;
  reaction: ReactionDef;
}

/** Checks a fused cast against the Fusion Altar and returns the pair's Reaction. */
function altarFusion(ctx: Ctx, player: PlayerState, def: CardDef, prism?: string): AltarFusion {
  if (player.fusionsThisTurn >= ctx.db.rules.fusionsPerTurn) {
    fail('alreadyFused');
  }
  const altar = player.altar ?? fail('altarEmpty');
  if (!canFuse(def)) {
    fail('cannotFuse', def.id);
  }
  const key = reactionKeyFor(altar.element, def.element);
  const reaction = reactionFor(ctx.db, key, prism) ?? fail('choosePrism');
  return { altarCardId: altar.cardId, reaction };
}

/**
 * Casts a spell. A plain cast charges the Fusion Altar with it; a cast with `fuse` is the
 * second half of a fusion: it costs `fusionDiscount` less, resolves, then the pair's Reaction fires.
 */
export function doCastSpell(ctx: Ctx, action: CastAction): void {
  const { state, db } = ctx;
  const pid = state.active;
  const player = state.players[pid];
  const { inst, def } = handCard(ctx, player, action.uid);
  if (def.type !== 'spell') {
    fail(def.type === 'glyph' ? 'glyphsAreSet' : 'notSpell');
  }
  const fusion = action.fuse ? altarFusion(ctx, player, def, action.prism) : null;
  const cost = fusion ? spellFusionCost(db, player, inst) : spellCost(db, player, inst);
  if (player.mana < cost) {
    fail('notEnoughMana');
  }
  const effects = spellEffects(def, action.overcharge);
  const target = validatePick(ctx, { pid, effects, target: action.target, kind: 'spell', required: true });
  const reactionTarget = fusion ? reactionTargetOf(ctx, fusion, action) : undefined;
  player.mana -= cost;
  player.spellDiscount = 0;
  removeFromHand(player, inst.uid);
  lockOvercharge(player, def, action.overcharge);
  player.stats.played.push(def.id);
  if (fusion) {
    recordFusion(ctx, {
      pid,
      firstCardId: fusion.altarCardId,
      secondCardId: def.id,
      reaction: fusion.reaction,
    });
  } else {
    ctx.events.push({ type: 'cast', player: pid, cardId: def.id, overcharge: !!action.overcharge });
  }
  player.graveyard.push(def.id);
  // A countered fusion is still spent; a countered plain cast doesn't charge the Altar.
  if (wasCountered(ctx, pid, def.id)) {
    return;
  }
  runEffects(ctx, effects, { kind: 'spell', player: pid, cardId: def.id }, target);
  player.spellsThisTurn++;
  cleanup(ctx);
  const stillPlaying = fusion
    ? fireReaction(ctx, fusion.reaction, reactionTarget)
    : chargeAltar(ctx, player, def);
  if (stillPlaying) {
    afterSpells(ctx, pid, [{ inst, def }]);
  }
}

function reactionTargetOf(ctx: Ctx, fusion: AltarFusion, action: CastAction): TargetRef | undefined {
  return validatePick(ctx, {
    pid: ctx.state.active,
    effects: fusion.reaction.effects,
    target: action.reactionTarget,
    kind: 'reaction',
    required: false,
  });
}

/** Fires the fused pair's Reaction. Returns false when the game ended on the way. */
function fireReaction(ctx: Ctx, reaction: ReactionDef, target: TargetRef | undefined): boolean {
  if (ctx.state.phase !== 'main') {
    return false;
  }
  resolveReaction(ctx, ctx.state.active, reaction, target);
  return ctx.state.phase === 'main';
}

/** The latest fusable spell takes the Altar, replacing an older one. */
function chargeAltar(ctx: Ctx, player: PlayerState, def: CardDef): boolean {
  if (canFuse(def) && player.fusionsThisTurn < ctx.db.rules.fusionsPerTurn) {
    player.altar = { cardId: def.id, element: def.element };
  }
  return true;
}
