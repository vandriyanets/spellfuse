import type { AIConfig, Difficulty } from '../ai';
import { draftDeck } from '../ai/draft';
import { type ContentDB, heroIdFor } from '../content/db';
import { CORE_ELEMENTS, SECONDARY_ELEMENTS } from '../content/schema';
import { playerConfigOf } from '../engine';
import { hashSeed } from '../engine/rng';
import { alternatingPlayer, type GameConfig, type PlayerId } from '../engine/types';
import type { SimOptions } from './args';
import { runGame } from './runGame';
import { type Entry, SimStats } from './stats';

/** Ladder mode: the stronger AI gets a smaller search budget so a run stays quick. */
const LADDER_BUDGET_MS = 150;
/** Ladder opponents are drawn from the starter decks with this stride and offset. */
const LADDER_OPPONENT_STRIDE = 7;
const LADDER_OPPONENT_OFFSET = 3;
/** Seats swap every two games, so each AI plays both seats with both first players. */
const SEAT_SWAP_PERIOD = 4;
const LADDER_TICK_EVERY = 10;
const ARENA_TICK_EVERY = 20;

type Tick = () => void;

export const starterEntries = (db: ContentDB): Entry[] =>
  db.decks.map((deck) => ({
    label: deck.name,
    hero: deck.hero,
    secondary: deck.secondary,
    cards: deck.cards,
  }));

export interface Seating {
  seed: number;
  firstPlayer: PlayerId;
}

export function gameConfig({ seed, firstPlayer }: Seating, first: Entry, second: Entry): GameConfig {
  return { seed, firstPlayer, players: [playerConfigOf(first), playerConfigOf(second)] };
}

interface Match {
  seating: Seating;
  entries: [Entry, Entry];
  ais: [AIConfig, AIConfig];
}

function play(db: ContentDB, stats: SimStats, { seating, entries, ais }: Match): void {
  stats.record(runGame(db, gameConfig(seating, ...entries), ais), entries, ais);
}

/** Round robin of the starter decks. */
function playDecks(db: ContentDB, options: SimOptions, stats: SimStats, tick: Tick): void {
  const starter = starterEntries(db);
  const ai: AIConfig = { difficulty: options.difficulty };
  starter.forEach((first, firstIndex) => {
    starter.slice(firstIndex + 1).forEach((second, offset) => {
      const secondIndex = firstIndex + 1 + offset;
      for (let game = 0; game < options.games; game++) {
        const seating = {
          seed: hashSeed(options.seed, firstIndex, secondIndex, game),
          firstPlayer: alternatingPlayer(game),
        };
        play(db, stats, { seating, entries: [first, second], ais: [ai, ai] });
      }
      tick();
    });
  });
}

function ladderAis(game: number, stronger: Difficulty, weaker: Difficulty): [AIConfig, AIConfig] {
  const strong: AIConfig = { difficulty: stronger, budgetMs: LADDER_BUDGET_MS };
  const weak: AIConfig = { difficulty: weaker };
  return game % SEAT_SWAP_PERIOD < SEAT_SWAP_PERIOD / 2 ? [strong, weak] : [weak, strong];
}

/** Hard vs Normal and Normal vs Easy, alternating seats. */
function playLadder(db: ContentDB, options: SimOptions, stats: SimStats, tick: Tick): void {
  const starter = starterEntries(db);
  const rungs: [Difficulty, Difficulty][] = [
    ['hard', 'normal'],
    ['normal', 'easy'],
  ];
  for (const [stronger, weaker] of rungs) {
    for (let game = 0; game < options.games; game++) {
      const first = starter[game % starter.length];
      const second = starter[(game * LADDER_OPPONENT_STRIDE + LADDER_OPPONENT_OFFSET) % starter.length];
      if (!first || !second) {
        continue;
      }
      const seating = {
        seed: hashSeed(options.seed, stronger, weaker, game),
        firstPlayer: alternatingPlayer(game),
      };
      play(db, stats, { seating, entries: [first, second], ais: ladderAis(game, stronger, weaker) });
      if (game % LADDER_TICK_EVERY === 0) {
        tick();
      }
    }
  }
}

/** An AI-drafted arena deck for one side of arena game `game`. */
function arenaEntry(db: ContentDB, seed: number, game: number, side: number): Entry {
  // Every main element meets every other one: the opponent's offset cycles through 1..n-1
  // (a fixed offset of 3 paired each of 6 elements with a single opponent).
  const elementCount = CORE_ELEMENTS.length;
  const opponentOffset = 1 + (Math.floor(game / elementCount) % (elementCount - 1));
  const mainIndexes = [game % elementCount, (game + opponentOffset) % elementCount];
  const main = CORE_ELEMENTS[mainIndexes[side] ?? 0] ?? 'fire';
  const secondaries = SECONDARY_ELEMENTS.filter((element) => element !== main);
  const rotation = Math.floor(game / (elementCount * (elementCount - 1))) + game + side;
  const secondary = secondaries[rotation % secondaries.length] ?? 'water';
  const rng = { rng: hashSeed(seed, 'arena', game, side) };
  return {
    label: `${main}/${secondary}`,
    hero: heroIdFor(main),
    secondary,
    cards: draftDeck(db, { main, secondary }, rng),
  };
}

/** Random AI-drafted decks across the element pairs. */
function playArena(db: ContentDB, options: SimOptions, stats: SimStats, tick: Tick): void {
  const ai: AIConfig = { difficulty: options.difficulty };
  for (let game = 0; game < options.games; game++) {
    const entries: [Entry, Entry] = [
      arenaEntry(db, options.seed, game, 0),
      arenaEntry(db, options.seed, game, 1),
    ];
    const seating = {
      seed: hashSeed(options.seed, 'arena-game', game),
      firstPlayer: alternatingPlayer(game),
    };
    play(db, stats, { seating, entries, ais: [ai, ai] });
    if (game % ARENA_TICK_EVERY === 0) {
      tick();
    }
  }
}

export function runSimulation(db: ContentDB, options: SimOptions, tick: Tick = () => undefined): SimStats {
  const stats = new SimStats(db);
  const runners = { decks: playDecks, ladder: playLadder, arena: playArena };
  const run = runners[options.mode];
  if (!run) {
    throw new Error(`Unknown mode "${options.mode}" (decks, ladder or arena)`);
  }
  run(db, options, stats, tick);
  return stats;
}
