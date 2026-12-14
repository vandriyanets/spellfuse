import type { ContentDB } from '../content/db';
import type { CardDef } from '../content/schema';
import type { GameEvent, GameState, PlayerId } from './types';

export class RuleError extends Error {}

export const fail = (msg: string): never => {
  throw new RuleError(msg);
};

export interface Ctx {
  db: ContentDB;
  s: GameState;
  ev: GameEvent[];
  depth: number;
}

export type SourceKind = 'spell' | 'unit' | 'power' | 'reaction' | 'glyph' | 'weapon';

export interface Source {
  kind: SourceKind;
  player: PlayerId;
  cardId?: string;
  unitUid?: number;
  unitIndex?: number;
  triggerUnit?: number;
  triggerCard?: string;
  counter?: { countered: boolean };
}

export function cardDef(ctx: Ctx, id: string): CardDef | undefined {
  return ctx.db.cards.get(id);
}
