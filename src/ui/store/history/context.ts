import type { ContentDB } from '../../../content/db';
import { findUnit } from '../../../engine';
import type { GameEvent, GameState, PlayerId, TargetRef } from '../../../engine/types';
import { tu } from '../../../i18n/core';

/** What the history builder needs to name things: content, the states around the action. */
export interface HistoryCtx {
  db: ContentDB;
  before: GameState;
  after: GameState;
  human: PlayerId;
  /** Units seen in this action's events, so units that came and went still have a name. */
  known: Map<number, { cardId: string; owner: PlayerId }>;
}

export function makeCtx(
  db: ContentDB,
  before: GameState,
  after: GameState,
  events: GameEvent[],
  human: PlayerId,
): HistoryCtx {
  const known = new Map<number, { cardId: string; owner: PlayerId }>();
  for (const e of events) {
    if (e.t === 'play') known.set(e.uid, { cardId: e.cardId, owner: e.player });
    if (e.t === 'summon' || e.t === 'death' || e.t === 'bounce')
      known.set(e.unit, { cardId: e.cardId, owner: e.player });
  }
  return { db, before, after, human, known };
}

export const cardName = (c: HistoryCtx, id: string) => c.db.cards.get(id)?.name ?? id;

export function unitInfo(c: HistoryCtx, uid: number) {
  const u = findUnit(c.before, uid)?.unit ?? findUnit(c.after, uid)?.unit;
  return u ? { cardId: u.cardId, owner: u.owner } : c.known.get(uid);
}

/** "your hero", "the enemy hero", or the unit's card name. */
export function refLabel(c: HistoryCtx, r: TargetRef) {
  if (r.kind === 'hero') return r.player === c.human ? tu('log.yourHero') : tu('log.enemyHero');
  const u = unitInfo(c, r.uid);
  return u ? cardName(c, u.cardId) : tu('log.aUnit');
}

export function refSide(c: HistoryCtx, r: TargetRef): PlayerId | undefined {
  return r.kind === 'hero' ? r.player : unitInfo(c, r.uid)?.owner;
}

export const reactionName = (db: ContentDB, id: string) =>
  Object.values(db.elements.reactions).find((x) => x.id === id)?.name ?? id;
