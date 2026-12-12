import type { CardDef, Effect } from '../../content/schema';
import { type Ctx, cardDef, fail, type SourceKind } from '../context';
import { addCardToHand } from '../primitives';
import { sameRef } from '../queries/refs';
import { pickCandidates, pickSpecOf } from '../queries/targets';
import { cleanup, runTriggers } from '../resolution';
import type { CardInst, PlayerId, PlayerState, TargetRef } from '../types';

export function handCard(ctx: Ctx, p: PlayerState, uid: number) {
  const inst = p.hand.find((c) => c.uid === uid) ?? fail('That card is not in your hand');
  const def = cardDef(ctx, inst.cardId) ?? fail('Unknown card');
  return { inst, def };
}

export function removeFromHand(p: PlayerState, uid: number) {
  p.hand = p.hand.filter((c) => c.uid !== uid);
}

export function validatePick(
  ctx: Ctx,
  pid: PlayerId,
  effects: Effect[],
  target: TargetRef | undefined,
  kind: SourceKind,
  required: boolean,
): TargetRef | undefined {
  const spec = pickSpecOf(effects);
  if (!spec) return undefined;
  const cands = pickCandidates(ctx.db, ctx.s, pid, spec.target, { kind, filter: spec.filter });
  if (!cands.length) {
    if (required) fail('There is no valid target');
    return undefined;
  }
  if (!target) fail('Choose a target');
  if (!cands.some((c) => sameRef(c, target!))) fail('That is not a valid target');
  return target;
}

export function spellEffects(def: CardDef, overcharge?: boolean) {
  if (!overcharge) return def.effects;
  return def.overcharge?.effects ?? fail(`${def.name} has no Overcharge`);
}

export function afterSpells(ctx: Ctx, pid: PlayerId, played: { inst: CardInst; def: CardDef }[]) {
  for (let i = 0; i < played.length; i++) {
    runTriggers(ctx, pid, 'spellsong');
    cleanup(ctx);
  }
  if (ctx.s.phase !== 'main') return;
  for (const { inst, def } of played) {
    if (def.echo && !inst.echo) addCardToHand(ctx, pid, def.id, true);
  }
}
