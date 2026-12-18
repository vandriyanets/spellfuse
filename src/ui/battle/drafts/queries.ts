import type { ContentDB } from '../../../content/db';
import type { CardDef } from '../../../content/schema';
import { findUnit, handCardOf, reactionKeyFor } from '../../../engine';
import type { CardInst, GameState, PlayerId } from '../../../engine/types';
import type { Draft } from './types';

export interface KnownHandCard {
  inst: CardInst;
  def: CardDef;
}

/** A hand card and its definition. */
export function findHandCard(
  db: ContentDB,
  state: GameState,
  pid: PlayerId,
  uid: number,
): KnownHandCard | null {
  const inst = handCardOf(state.players[pid], uid);
  const def = inst && db.cards.get(inst.cardId);
  return inst && def ? { inst, def } : null;
}

/** The Reaction key a draft will fire (a fused cast, or a unit's second infusion), if any. */
export function reactionKeyOfDraft(
  db: ContentDB,
  state: GameState,
  pid: PlayerId,
  draft: Draft,
): string | null {
  if (draft.kind === 'castSpell' && draft.fuse) {
    const altar = state.players[pid].altar;
    const card = findHandCard(db, state, pid, draft.uid);
    return altar && card ? reactionKeyFor(altar.element, card.def.element) : null;
  }
  if (draft.kind === 'infuse' && draft.unit !== undefined) {
    const unit = findUnit(state, draft.unit)?.unit;
    const card = findHandCard(db, state, pid, draft.uid);
    const firstInfusion = unit?.infusions[0];
    if (unit && card && firstInfusion && !unit.ascended && unit.infusions.length === 1) {
      return reactionKeyFor(firstInfusion, card.def.element);
    }
  }
  return null;
}
