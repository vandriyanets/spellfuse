import type { ContentDB } from '../content/db';
import type { DeckDef } from '../content/schema';
import { hashSeed } from '../engine/rng';
import { alternatingPlayer } from '../engine/types';
import { gameConfig } from './modes';
import { runGame } from './runGame';
import type { Entry } from './stats';

const entryOf = (deck: DeckDef): Entry => ({ ...deck, label: deck.name });

export interface WinRateOptions {
  games: number;
  /** Seeds a different series of games. */
  salt: number;
}

/** Win rate of `deck` (always seat 0, alternating who goes first) against each of `others`. */
export function winRate(
  db: ContentDB,
  deck: DeckDef,
  others: DeckDef[],
  { games, salt }: WinRateOptions,
): number {
  let wins = 0;
  let total = 0;
  others.forEach((opponent, opponentIndex) => {
    for (let game = 0; game < games; game++) {
      const seating = { seed: hashSeed(salt, opponentIndex, game), firstPlayer: alternatingPlayer(game) };
      const config = gameConfig(seating, entryOf(deck), entryOf(opponent));
      const result = runGame(db, config, [{ difficulty: 'normal' }, { difficulty: 'normal' }]);
      total++;
      if (result.state.winner === 0) {
        wins++;
      }
    }
  });
  return wins / total;
}
