import type { AIConfig, Difficulty } from '../ai';
import { draftDeck } from '../ai/draft';
import type { ContentDB } from '../content/db';
import { CORE_ELEMENTS, SECONDARY_ELEMENTS } from '../content/schema';
import { hashSeed } from '../engine/rng';
import type { GameConfig, PlayerId } from '../engine/types';
import type { SimOptions } from './args';
import { runGame } from './runGame';
import { type Entry, SimStats } from './stats';

export const starterEntries = (db: ContentDB): Entry[] =>
  db.decks.map((d) => ({ label: d.name, hero: d.hero, secondary: d.secondary, cards: d.cards }));

export function gameConfig(seed: number, firstPlayer: PlayerId, a: Entry, b: Entry): GameConfig {
  return {
    seed,
    firstPlayer,
    players: [
      { heroId: a.hero, secondary: a.secondary, deck: a.cards },
      { heroId: b.hero, secondary: b.secondary, deck: b.cards },
    ],
  };
}

function play(
  db: ContentDB,
  stats: SimStats,
  cfg: GameConfig,
  a: Entry,
  b: Entry,
  ais: [AIConfig, AIConfig],
) {
  stats.record(runGame(db, cfg, ais), [a, b], ais);
}

/** Round robin of the starter decks. */
function playDecks(db: ContentDB, o: SimOptions, stats: SimStats, tick: () => void) {
  const starter = starterEntries(db);
  const ai: AIConfig = { difficulty: o.difficulty };
  for (let i = 0; i < starter.length; i++) {
    for (let j = i + 1; j < starter.length; j++) {
      const a = starter[i]!;
      const b = starter[j]!;
      for (let g = 0; g < o.games; g++) {
        play(db, stats, gameConfig(hashSeed(o.seed, i, j, g), (g % 2) as PlayerId, a, b), a, b, [ai, ai]);
      }
      tick();
    }
  }
}

/** Hard vs Normal and Normal vs Easy, alternating seats. */
function playLadder(db: ContentDB, o: SimOptions, stats: SimStats, tick: () => void) {
  const starter = starterEntries(db);
  const pairs: [Difficulty, Difficulty][] = [
    ['hard', 'normal'],
    ['normal', 'easy'],
  ];
  for (const [x, y] of pairs) {
    for (let g = 0; g < o.games; g++) {
      const a = starter[g % starter.length]!;
      const b = starter[(g * 7 + 3) % starter.length]!;
      const ais: [AIConfig, AIConfig] =
        g % 4 < 2
          ? [{ difficulty: x, budgetMs: 150 }, { difficulty: y }]
          : [{ difficulty: y }, { difficulty: x, budgetMs: 150 }];
      play(db, stats, gameConfig(hashSeed(o.seed, x, y, g), (g % 2) as PlayerId, a, b), a, b, ais);
      if (g % 10 === 0) tick();
    }
  }
}

/** Random AI-drafted decks across the element pairs. */
function playArena(db: ContentDB, o: SimOptions, stats: SimStats, tick: () => void) {
  const ai: AIConfig = { difficulty: o.difficulty };
  for (let g = 0; g < o.games; g++) {
    // Every main element meets every other one: the opponent's offset cycles through 1..n-1
    // (a fixed offset of 3 paired each of 6 elements with a single opponent).
    const n = CORE_ELEMENTS.length;
    const mains = [g % n, (g + 1 + (Math.floor(g / n) % (n - 1))) % n];
    const make = (k: number): Entry => {
      const holder = { rng: hashSeed(o.seed, 'arena', g, k) };
      const main = CORE_ELEMENTS[mains[k]!]!;
      const options = SECONDARY_ELEMENTS.filter((e) => e !== main);
      const sec = options[(Math.floor(g / (n * (n - 1))) + g + k) % options.length]!;
      return {
        label: `${main}/${sec}`,
        hero: `hero-${main}`,
        secondary: sec,
        cards: draftDeck(db, main, sec, holder),
      };
    };
    const a = make(0);
    const b = make(1);
    play(db, stats, gameConfig(hashSeed(o.seed, 'arena-game', g), (g % 2) as PlayerId, a, b), a, b, [ai, ai]);
    if (g % 20 === 0) tick();
  }
}

export function runSimulation(db: ContentDB, o: SimOptions, tick: () => void = () => {}): SimStats {
  const stats = new SimStats(db);
  const run = { decks: playDecks, ladder: playLadder, arena: playArena }[o.mode];
  if (!run) throw new Error(`Unknown mode "${o.mode}" (decks, ladder or arena)`);
  run(db, o, stats, tick);
  return stats;
}
