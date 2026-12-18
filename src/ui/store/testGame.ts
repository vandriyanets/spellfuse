import { getDB } from '../../content/db';
import { newGame, playerConfigOf } from '../../engine';
import type { GameState } from '../../engine/types';

/** Shared setup for the store's tests (not used by the app). */
export const db = getDB();

/** A mirror match of the first starter deck, still in the mulligan. */
export function freshGame(): GameState {
  const [deck] = db.decks;
  if (!deck) {
    throw new Error('content has no starter decks');
  }
  return newGame(db, { seed: 1, firstPlayer: 0, players: [playerConfigOf(deck), playerConfigOf(deck)] });
}

/** The same match past the mulligan (the history ignores that phase). */
export const gameInProgress = (): GameState => ({ ...freshGame(), phase: 'main' });
