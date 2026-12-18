import type { ContentDB } from '../content/db';
import type { CardDef } from '../content/schema';
import type { GameEvent, GameState, PlayerId } from './types';

export { fail, RuleError } from './errors';

/** Everything an action needs while it resolves: the content, the state it mutates and the events it emits. */
export interface Ctx {
  db: ContentDB;
  state: GameState;
  events: GameEvent[];
  /** How deep the current chain of triggered effects is (see MAX_TRIGGER_DEPTH). */
  depth: number;
}

/** Triggered effects stop resolving past this depth, so two units can't trigger each other forever. */
export const MAX_TRIGGER_DEPTH = 64;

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
