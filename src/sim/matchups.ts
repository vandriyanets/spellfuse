import type { ContentDB } from '../content/db';
import type { DeckDef } from '../content/schema';
import { hashSeed } from '../engine/rng';
import type { PlayerId } from '../engine/types';
import { runGame } from './runGame';

/** Win rate of `deck` (always seat 0, alternating who goes first) against each of `others`. */
export function winRate(db: ContentDB, deck: DeckDef, others: DeckDef[], games: number, salt: number) {
  let wins = 0;
  let total = 0;
  others.forEach((o, oi) => {
    for (let g = 0; g < games; g++) {
      const r = runGame(
        db,
        {
          seed: hashSeed(salt, oi, g),
          firstPlayer: (g % 2) as PlayerId,
          players: [
            { heroId: deck.hero, secondary: deck.secondary, deck: deck.cards },
            { heroId: o.hero, secondary: o.secondary, deck: o.cards },
          ],
        },
        [{ difficulty: 'normal' }, { difficulty: 'normal' }],
      );
      total++;
      if (r.state.winner === 0) wins++;
    }
  });
  return wins / total;
}
