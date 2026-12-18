import type { ContentDB } from '../../../content/db';
import { findUnit } from '../../../engine';
import type { GameEvent, GameState, PlayerId, TargetRef } from '../../../engine/types';
import { tUi } from '../../../i18n/core';

/** One action: the states around it and the events it produced. */
export interface ActionRecord {
  before: GameState;
  after: GameState;
  events: GameEvent[];
}

interface KnownUnit {
  cardId: string;
  owner: PlayerId;
}

/** What the history builder needs to name things: content, the states around the action. */
export interface HistoryCtx {
  db: ContentDB;
  before: GameState;
  after: GameState;
  human: PlayerId;
  /** Units seen in this action's events, so units that came and went still have a name. */
  known: Map<number, KnownUnit>;
}

export function makeCtx(db: ContentDB, { before, after, events }: ActionRecord, human: PlayerId): HistoryCtx {
  const known = new Map<number, KnownUnit>();
  for (const event of events) {
    if (event.type === 'play') {
      known.set(event.uid, { cardId: event.cardId, owner: event.player });
    }
    if (event.type === 'summon' || event.type === 'death' || event.type === 'bounce') {
      known.set(event.unit, { cardId: event.cardId, owner: event.player });
    }
  }
  return { db, before, after, human, known };
}

export const cardName = (ctx: HistoryCtx, cardId: string): string => ctx.db.cards.get(cardId)?.name ?? cardId;

export function unitInfo(ctx: HistoryCtx, uid: number): KnownUnit | undefined {
  const unit = findUnit(ctx.before, uid)?.unit ?? findUnit(ctx.after, uid)?.unit;
  return unit ? { cardId: unit.cardId, owner: unit.owner } : ctx.known.get(uid);
}

/** "your hero", "the enemy hero", or the unit's card name. */
export function refLabel(ctx: HistoryCtx, ref: TargetRef): string {
  if (ref.kind === 'hero') {
    return ref.player === ctx.human ? tUi('log.yourHero') : tUi('log.enemyHero');
  }
  const unit = unitInfo(ctx, ref.uid);
  return unit ? cardName(ctx, unit.cardId) : tUi('log.aUnit');
}

export function refSide(ctx: HistoryCtx, ref: TargetRef): PlayerId | undefined {
  return ref.kind === 'hero' ? ref.player : unitInfo(ctx, ref.uid)?.owner;
}

export const reactionName = (db: ContentDB, reactionId: string): string =>
  Object.values(db.elements.reactions).find((reaction) => reaction.id === reactionId)?.name ?? reactionId;
