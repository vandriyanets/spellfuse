/**
 * How long games last per starter deck (turns per player), including mirror matches.
 *
 *   pnpm tsx scripts/turns-by-deck.ts [games per pairing, default 40]
 */
import { getDB } from '../src/content/db';
import { playerConfigOf, turnsPerPlayer } from '../src/engine';
import { hashSeed } from '../src/engine/rng';
import { alternatingPlayer, type GameConfig } from '../src/engine/types';
import { runGame } from '../src/sim/runGame';
import { positional } from './lib/args';

const DEFAULT_GAMES = 40;
const NAME_COLUMN = 16;

const db = getDB();
const games = Number(positional(0) ?? DEFAULT_GAMES);
const lengthsByDeck = new Map<string, number[]>();

/** Average turns per player over `games` Normal-vs-Normal games of two starter decks. */
function averageTurns(firstIndex: number, secondIndex: number): number {
  const [first, second] = [db.decks[firstIndex], db.decks[secondIndex]];
  if (!first || !second) {
    throw new Error('Missing starter deck');
  }
  let total = 0;
  for (let game = 0; game < games; game++) {
    const config = {
      seed: hashSeed(firstIndex, secondIndex, game),
      firstPlayer: alternatingPlayer(game),
      players: [playerConfigOf(first), playerConfigOf(second)] satisfies GameConfig['players'],
    };
    total += turnsPerPlayer(
      runGame(db, config, [{ difficulty: 'normal' }, { difficulty: 'normal' }]).state.turn,
    );
  }
  return total / games;
}

db.decks.forEach((first, firstIndex) => {
  db.decks.slice(firstIndex).forEach((second, offset) => {
    const average = averageTurns(firstIndex, firstIndex + offset);
    for (const deck of new Set([first, second])) {
      lengthsByDeck.set(deck.name, [...(lengthsByDeck.get(deck.name) ?? []), average]);
    }
    if (offset === 0) {
      console.log(`mirror ${first.name}: ${average.toFixed(1)}`);
    }
  });
});
for (const [name, lengths] of lengthsByDeck) {
  const mean = lengths.reduce((sum, length) => sum + length, 0) / lengths.length;
  console.log(name.padEnd(NAME_COLUMN), mean.toFixed(1));
}
