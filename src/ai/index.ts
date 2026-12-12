import type { ContentDB } from '../content/db';
import type { Action, GameState, PlayerId } from '../engine/types';
import { beam } from './beam';
import { END } from './end';
import { DEFAULT_PERSONA, type Persona } from './evaluate';
import { greedy } from './greedy';

export type Difficulty = 'easy' | 'normal' | 'hard';
export const DIFFICULTIES: Difficulty[] = ['easy', 'normal', 'hard'];

export interface AIConfig {
  difficulty: Difficulty;
  persona?: Persona;
  /** Hard AI search budget per decision. */
  budgetMs?: number;
}

export function harderOf(d: Difficulty): Difficulty {
  return d === 'easy' ? 'normal' : 'hard';
}

/** Throw back expensive cards and spells costing 4+. */
export function aiMulligan(db: ContentDB, view: GameState, pid: PlayerId): Action {
  const replace = view.players[pid].hand
    .filter((c) => {
      const d = db.cards.get(c.cardId);
      return !!d && (d.cost >= 5 || (d.type !== 'unit' && d.cost >= 4));
    })
    .map((c) => c.uid);
  return { type: 'mulligan', player: pid, replace };
}

/** Pick the next action for the active player. `view` should come from `viewFor` (no peeking). */
export function chooseAction(db: ContentDB, view: GameState, cfg: AIConfig): Action {
  if (view.phase !== 'main') return END;
  const persona = cfg.persona ?? DEFAULT_PERSONA;
  switch (cfg.difficulty) {
    case 'easy':
      return greedy(db, view, { ...persona, aggression: persona.aggression * 1.2 }, 14);
    case 'normal':
      return greedy(db, view, persona, 0);
    case 'hard':
      return beam(db, view, { ...persona, aggression: persona.aggression * 1.05 }, cfg.budgetMs ?? 600);
  }
}
