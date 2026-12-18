import type { CardDef, Effect } from '../../content/schema';
import { type Ctx, cardDef, fail, type SourceKind } from '../context';
import { addCardToHand } from '../primitives';
import { sameRef } from '../queries/refs';
import { enemyHasGuardian, pickCandidates, pickSpecOf } from '../queries/targets';
import { cleanup, runTriggers } from '../resolution';
import type { CardInst, PlayerId, PlayerState, TargetRef } from '../types';

export interface HandCard {
  inst: CardInst;
  def: CardDef;
}

export function handCard(ctx: Ctx, player: PlayerState, uid: number): HandCard {
  const inst = player.hand.find((card) => card.uid === uid) ?? fail('notInHand');
  const def = cardDef(ctx, inst.cardId) ?? fail('unknownCard');
  return { inst, def };
}

export function removeFromHand(player: PlayerState, uid: number): void {
  player.hand = player.hand.filter((card) => card.uid !== uid);
}

export interface PickRequest {
  pid: PlayerId;
  effects: Effect[];
  target: TargetRef | undefined;
  kind: SourceKind;
  /** A required pick refuses the action when nothing can be chosen; an optional one just skips it. */
  required: boolean;
}

export function validatePick(ctx: Ctx, request: PickRequest): TargetRef | undefined {
  const spec = pickSpecOf(request.effects);
  if (!spec) {
    return undefined;
  }
  const candidates = pickCandidates(ctx.db, ctx.state, spec.target, {
    pid: request.pid,
    kind: request.kind,
    filter: spec.filter,
  });
  if (!candidates.length) {
    if (request.required) {
      fail('noValidTarget');
    }
    return undefined;
  }
  const { target } = request;
  if (!target) {
    return fail('chooseTarget');
  }
  if (!candidates.some((candidate) => sameRef(candidate, target))) {
    fail('invalidTarget');
  }
  return target;
}

/** Refuse an attack on a target it may not hit: a Guardian must be attacked first. */
export function failBlockedAttack(ctx: Ctx, pid: PlayerId): never {
  return fail(enemyHasGuardian(ctx.state, pid) ? 'guardianFirst' : 'invalidTarget');
}

export function spellEffects(def: CardDef, overcharge?: boolean): Effect[] {
  if (!overcharge) {
    return def.effects;
  }
  return def.overcharge?.effects ?? fail('noOvercharge', def.id);
}

export function afterSpells(ctx: Ctx, pid: PlayerId, played: HandCard[]): void {
  for (const _spell of played) {
    runTriggers(ctx, pid, 'spellsong');
    cleanup(ctx);
  }
  if (ctx.state.phase !== 'main') {
    return;
  }
  for (const { inst, def } of played) {
    if (def.echo && !inst.echo) {
      addCardToHand(ctx, pid, def.id, { echo: true });
    }
  }
}
