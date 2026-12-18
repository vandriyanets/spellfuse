/**
 * Plays one AI-vs-AI game and prints it turn by turn, as the battle history tells it.
 *
 *   pnpm tsx scripts/debug-game.ts [first deck index] [second deck index] [difficulty] [seed]
 */
import { aiMulligan, chooseAction, DIFFICULTIES } from '../src/ai';
import { getDB } from '../src/content/db';
import { applyAction, newGame, playerConfigOf, viewFor } from '../src/engine';
import { type GameState, other, PLAYER_IDS } from '../src/engine/types';
import { buildHistory } from '../src/ui/store/history/build';
import { positional } from './lib/args';

/** Where each argument sits on the command line, and its default. */
const ARG = { firstDeck: 0, secondDeck: 1, difficulty: 2, seed: 3 } as const;
const DEFAULTS = { firstDeck: 0, secondDeck: 4, seed: 7 };
const MAX_ACTIONS = 2000;

const db = getDB();
const first = db.decks[Number(positional(ARG.firstDeck) ?? DEFAULTS.firstDeck)];
const second = db.decks[Number(positional(ARG.secondDeck) ?? DEFAULTS.secondDeck)];
const difficulty = DIFFICULTIES.find((each) => each === positional(ARG.difficulty)) ?? 'normal';
if (!first || !second) {
  throw new Error(`Deck indexes must be below ${db.decks.length}`);
}

let lastId = 0;
const nextId = (): number => ++lastId;
const cardName = (cardId: string): string => db.cards.get(cardId)?.name ?? cardId;

function describeTurn(current: GameState, pid: 0 | 1, turn: number): string {
  const player = current.players[pid];
  const opponent = current.players[other(pid)];
  const mine = `hp ${player.health}+${player.armor} mana ${player.maxMana} hand ${player.hand.length} board ${player.board.length}`;
  return `T${turn} P${pid} ${mine} | opp hp ${opponent.health}+${opponent.armor} board ${opponent.board.length}`;
}

let state = newGame(db, {
  seed: Number(positional(ARG.seed) ?? DEFAULTS.seed),
  players: [playerConfigOf(first), playerConfigOf(second)],
});
for (const pid of PLAYER_IDS) {
  state = applyAction(db, state, aiMulligan(db, viewFor(state, pid), pid)).state;
}
for (let actions = 0; state.phase === 'main' && actions < MAX_ACTIONS; actions++) {
  const action = chooseAction(db, viewFor(state, state.active), { difficulty });
  const result = applyAction(db, state, action);
  if (result.error) {
    console.log('ILLEGAL', action, result.error);
    break;
  }
  const record = { before: state, after: result.state, events: result.events };
  state = result.state;
  for (const entry of buildHistory(db, record, { human: 0, nextId })) {
    console.log(
      entry.kind === 'turn'
        ? describeTurn(state, entry.player, entry.turn)
        : `  P${entry.player} ${entry.kind} ${entry.cards.map(cardName).join(' + ')}`,
    );
    for (const effect of entry.effects) {
      console.log(`    ${effect.text}`);
    }
  }
}
console.log(`${first.name} vs ${second.name}: winner`, state.winner, 'turns', state.turn);
