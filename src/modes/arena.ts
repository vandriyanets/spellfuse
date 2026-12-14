import { type Difficulty, harderOf } from '../ai';
import { draftDeck, draftOffer } from '../ai/draft';
import type { ContentDB } from '../content/db';
import { CORE_ELEMENTS, SECONDARY_ELEMENTS, type SecondaryElement } from '../content/schema';
import { hashSeed, pickRandom, shuffle } from '../engine/rng';

export const ARENA_MAX_WINS = 7;
export const ARENA_MAX_LOSSES = 3;

export interface HeroChoice {
  heroId: string;
  secondary: SecondaryElement;
}

export interface ArenaRun {
  version: 1;
  difficulty: Difficulty;
  status: 'hero' | 'draft' | 'ready' | 'done';
  heroOptions: HeroChoice[];
  hero?: HeroChoice;
  picks: string[];
  offer: string[];
  wins: number;
  losses: number;
  history: { opponent: string; heroId: string; won: boolean }[];
  rng: number;
  startedAt: number;
}

/** Every mage can lead an Arena run; Nature is a main element only. */
const pairsOf = () =>
  CORE_ELEMENTS.flatMap((main) =>
    SECONDARY_ELEMENTS.filter((s) => s !== main).map((secondary) => ({ main, secondary })),
  );

export function newRun(db: ContentDB, difficulty: Difficulty, seed: number): ArenaRun {
  const rng = { rng: seed >>> 0 || 1 };
  const pairs: HeroChoice[] = pairsOf().map((p) => ({ heroId: `hero-${p.main}`, secondary: p.secondary }));
  // Three options with three different heroes.
  const options: HeroChoice[] = [];
  for (const p of shuffle(rng, pairs)) {
    if (options.length < 3 && !options.some((o) => o.heroId === p.heroId) && db.heroes.has(p.heroId))
      options.push(p);
  }
  return {
    version: 1,
    difficulty,
    status: 'hero',
    heroOptions: options,
    picks: [],
    offer: [],
    wins: 0,
    losses: 0,
    history: [],
    rng: rng.rng,
    startedAt: Date.now(),
  };
}

const mainOf = (db: ContentDB, h: HeroChoice) => db.heroes.get(h.heroId)!.element;

export function chooseHero(db: ContentDB, run: ArenaRun, index: number): ArenaRun {
  const hero = run.heroOptions[index];
  if (!hero || run.status !== 'hero') return run;
  const rng = { rng: run.rng };
  const offer = draftOffer(db, mainOf(db, hero), hero.secondary, [], rng);
  return { ...run, hero, status: 'draft', offer, rng: rng.rng };
}

export function pickCard(db: ContentDB, run: ArenaRun, cardId: string): ArenaRun {
  if (run.status !== 'draft' || !run.hero || !run.offer.includes(cardId)) return run;
  const picks = [...run.picks, cardId];
  if (picks.length >= db.rules.deckSize) return { ...run, picks, offer: [], status: 'ready' };
  const rng = { rng: run.rng };
  const offer = draftOffer(db, mainOf(db, run.hero), run.hero.secondary, picks, rng);
  return { ...run, picks, offer, rng: rng.rng };
}

export interface Opponent {
  heroId: string;
  secondary: SecondaryElement;
  cards: string[];
  difficulty: Difficulty;
}

/** Deterministic opponent for the next match: an AI-drafted deck, harder near the end of the run. */
export function nextOpponent(db: ContentDB, run: ArenaRun): Opponent {
  const game = run.wins + run.losses;
  const rng = { rng: hashSeed(run.startedAt, 'opponent', game) };
  const main = pickRandom(rng, CORE_ELEMENTS)!;
  const secondary = pickRandom(
    rng,
    SECONDARY_ELEMENTS.filter((e) => e !== main),
  )!;
  const late = run.wins >= ARENA_MAX_WINS - 2;
  return {
    heroId: `hero-${main}`,
    secondary,
    cards: draftDeck(db, main, secondary, rng),
    difficulty: late ? harderOf(run.difficulty) : run.difficulty,
  };
}

export function recordResult(
  run: ArenaRun,
  opponentHero: string,
  opponentName: string,
  won: boolean,
): ArenaRun {
  const wins = run.wins + (won ? 1 : 0);
  const losses = run.losses + (won ? 0 : 1);
  return {
    ...run,
    wins,
    losses,
    history: [...run.history, { opponent: opponentName, heroId: opponentHero, won }],
    status: wins >= ARENA_MAX_WINS || losses >= ARENA_MAX_LOSSES ? 'done' : 'ready',
  };
}
