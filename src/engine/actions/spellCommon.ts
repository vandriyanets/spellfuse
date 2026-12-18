import type { CardDef, ReactionDef } from '../../content/schema';
import type { Ctx } from '../context';
import { cleanup, fireGlyphs } from '../resolution';
import { other, type PlayerId, type PlayerState } from '../types';

/** An Overcharged spell locks some of its caster's mana next turn. */
export function lockOvercharge(player: PlayerState, def: CardDef, overcharge: boolean | undefined): void {
  if (overcharge && def.overcharge) {
    player.lockNext += def.overcharge.lock;
  }
}

/**
 * Lets the enemy's "when an enemy casts a spell" glyphs react to `cardId`.
 * Returns true when a glyph countered it; the spell is then spent without effect.
 */
export function wasCountered(ctx: Ctx, pid: PlayerId, cardId: string): boolean {
  const counter = { countered: false };
  fireGlyphs(ctx, other(pid), 'enemy-spell', { triggerCard: cardId, counter });
  if (!counter.countered) {
    return false;
  }
  ctx.events.push({ type: 'countered', player: pid, cardId });
  cleanup(ctx);
  return true;
}

export interface FusionPair {
  pid: PlayerId;
  firstCardId: string;
  secondCardId: string;
  reaction: ReactionDef;
}

/** Book-keeping shared by every fusion: one per turn, it empties the Altar, and it is announced. */
export function recordFusion(ctx: Ctx, fusion: FusionPair): void {
  const player = ctx.state.players[fusion.pid];
  player.fusionsThisTurn++;
  player.stats.fusions++;
  player.altar = null;
  ctx.events.push({
    type: 'fusion',
    player: fusion.pid,
    first: fusion.firstCardId,
    second: fusion.secondCardId,
    reaction: fusion.reaction.id,
  });
}
