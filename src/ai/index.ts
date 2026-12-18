import type { ContentDB } from '../content/db';
import type { Action, GameState, PlayerId } from '../engine/types';
import { beam } from './beam';
import { END } from './end';
import { DEFAULT_PERSONA, type Persona } from './evaluate';
import { greedy } from './greedy';
import { MULLIGAN, SEARCH } from './weights';

export type Difficulty = 'easy' | 'normal' | 'hard';
export const DIFFICULTIES: Difficulty[] = ['easy', 'normal', 'hard'];

export interface AIConfig {
  difficulty: Difficulty;
  persona?: Persona;
  /** Hard AI search budget per decision. */
  budgetMs?: number;
}

export function harderOf(difficulty: Difficulty): Difficulty {
  return difficulty === 'easy' ? 'normal' : 'hard';
}

/** Throw back expensive cards, and spells that cost a little less. */
export function aiMulligan(db: ContentDB, view: GameState, pid: PlayerId): Action {
  const tooExpensive = (cardId: string) => {
    const def = db.cards.get(cardId);
    if (!def) {
      return false;
    }
    const maxKept = def.type === 'unit' ? MULLIGAN.maxKeptCost : MULLIGAN.maxKeptSpellCost;
    return def.cost > maxKept;
  };
  const replace = view.players[pid].hand.filter((card) => tooExpensive(card.cardId)).map((card) => card.uid);
  return { type: 'mulligan', player: pid, replace };
}

/** Pick the next action for the active player. `view` should come from `viewFor` (no peeking). */
export function chooseAction(db: ContentDB, view: GameState, config: AIConfig): Action {
  if (view.phase !== 'main') {
    return END;
  }
  const persona = config.persona ?? DEFAULT_PERSONA;
  switch (config.difficulty) {
    case 'easy': {
      const reckless = { ...persona, aggression: persona.aggression * SEARCH.easyAggression };
      return greedy(db, view, reckless, SEARCH.easyNoise);
    }
    case 'normal':
      return greedy(db, view, persona, 0);
    case 'hard': {
      const pressing = { ...persona, aggression: persona.aggression * SEARCH.hardAggression };
      return beam(db, view, pressing, config.budgetMs ?? SEARCH.hardBudgetMs);
    }
  }
}
