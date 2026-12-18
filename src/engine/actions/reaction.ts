import type { ReactionDef } from '../../content/schema';
import type { Ctx } from '../context';
import { runEffects } from '../effects';
import { cleanup } from '../resolution';
import type { PlayerId, TargetRef } from '../types';

/** Fires a pair's Reaction (after both spells of a fusion resolved). */
export function resolveReaction(ctx: Ctx, pid: PlayerId, reaction: ReactionDef, target?: TargetRef): void {
  ctx.events.push({ type: 'reaction', player: pid, reaction: reaction.id });
  ctx.state.players[pid].stats.reactions.push(reaction.id);
  runEffects(ctx, reaction.effects, { kind: 'reaction', player: pid }, target);
  cleanup(ctx);
}
