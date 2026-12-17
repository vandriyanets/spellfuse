import type { ContentDB } from '../../../content/db';
import { findUnit, reactionKeyFor } from '../../../engine';
import type { GameState, PlayerId } from '../../../engine/types';
import type { Draft } from './types';

/** A hand card and its definition. */
export const card = (db: ContentDB, s: GameState, pid: PlayerId, uid: number) => {
  const inst = s.players[pid].hand.find((c) => c.uid === uid);
  return inst ? { inst, def: db.cards.get(inst.cardId)! } : null;
};

/** The Reaction key a draft will fire (a fused cast, or a unit's second infusion), if any. */
export function reactionKeyOfDraft(db: ContentDB, s: GameState, pid: PlayerId, d: Draft): string | null {
  if (d.kind === 'castSpell' && d.fuse) {
    const altar = s.players[pid].altar;
    const C = card(db, s, pid, d.uid);
    return altar && C ? reactionKeyFor(altar.element, C.def.element) : null;
  }
  if (d.kind === 'infuse' && d.unit !== undefined) {
    const u = findUnit(s, d.unit)?.unit;
    const C = card(db, s, pid, d.uid);
    if (u && C && !u.ascended && u.infusions.length === 1)
      return reactionKeyFor(u.infusions[0]!, C.def.element);
  }
  return null;
}
