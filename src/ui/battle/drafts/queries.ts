import type { ContentDB } from '../../../content/db';
import { findUnit, fusionCost, reactionKeyFor } from '../../../engine';
import type { GameState, PlayerId } from '../../../engine/types';
import type { Draft } from './types';

/** A hand card and its definition. */
export const card = (db: ContentDB, s: GameState, pid: PlayerId, uid: number) => {
  const inst = s.players[pid].hand.find((c) => c.uid === uid);
  return inst ? { inst, def: db.cards.get(inst.cardId)! } : null;
};

export function fusionPartners(db: ContentDB, s: GameState, pid: PlayerId, a: number): number[] {
  const p = s.players[pid];
  const A = card(db, s, pid, a);
  if (!A) return [];
  return p.hand
    .filter((c) => {
      if (c.uid === a) return false;
      const d = db.cards.get(c.cardId);
      return !!d && d.type === 'spell' && !d.noFuse && d.cost > 0 && fusionCost(db, p, A.inst, c) <= p.mana;
    })
    .map((c) => c.uid);
}

export function reactionKeyOfDraft(db: ContentDB, s: GameState, pid: PlayerId, d: Draft): string | null {
  if (d.kind === 'fuse' && d.b !== undefined) {
    const A = card(db, s, pid, d.a);
    const B = card(db, s, pid, d.b);
    return A && B ? reactionKeyFor(A.def.element, B.def.element) : null;
  }
  if (d.kind === 'infuse' && d.unit !== undefined) {
    const u = findUnit(s, d.unit)?.unit;
    const C = card(db, s, pid, d.uid);
    if (u && C && !u.ascended && u.infusions.length === 1)
      return reactionKeyFor(u.infusions[0]!, C.def.element);
  }
  return null;
}
