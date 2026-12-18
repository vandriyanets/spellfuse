import { type Difficulty, harderOf } from '../ai';
import { draftDeck, draftOffer } from '../ai/draft';
import { type ContentDB, heroIdFor, heroOf } from '../content/db';
import { CORE_ELEMENTS, SECONDARY_ELEMENTS, type SecondaryElement } from '../content/schema';
import { hashSeed, pickRandom, type RngHolder, shuffle } from '../engine/rng';

export const ARENA_MAX_WINS = 7;
export const ARENA_MAX_LOSSES = 3;
/** Mages offered at the start of a run (each a different hero). */
export const ARENA_HERO_OPTIONS = 3;
/** Opponents get harder once the run is this many wins from the end. */
const LATE_RUN_WINS_LEFT = 2;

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

/** Every mage can lead an Arena run; Nature and Harvest are main elements only. */
const heroChoices = (): HeroChoice[] =>
  CORE_ELEMENTS.flatMap((main) =>
    SECONDARY_ELEMENTS.filter((secondary) => secondary !== main).map((secondary) => ({
      heroId: heroIdFor(main),
      secondary,
    })),
  );

export function newRun(db: ContentDB, difficulty: Difficulty, seed: number): ArenaRun {
  const rng: RngHolder = { rng: seed >>> 0 || 1 };
  const options: HeroChoice[] = [];
  for (const choice of shuffle(rng, heroChoices())) {
    const newHero = !options.some((option) => option.heroId === choice.heroId);
    if (options.length < ARENA_HERO_OPTIONS && newHero && db.heroes.has(choice.heroId)) {
      options.push(choice);
    }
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

const colorsOf = (db: ContentDB, choice: HeroChoice) => ({
  main: heroOf(db, choice.heroId).element,
  secondary: choice.secondary,
});

export function chooseHero(db: ContentDB, run: ArenaRun, index: number): ArenaRun {
  const hero = run.heroOptions[index];
  if (!hero || run.status !== 'hero') {
    return run;
  }
  const rng: RngHolder = { rng: run.rng };
  const offer = draftOffer(db, colorsOf(db, hero), [], rng);
  return { ...run, hero, status: 'draft', offer, rng: rng.rng };
}

export function pickCard(db: ContentDB, run: ArenaRun, cardId: string): ArenaRun {
  if (run.status !== 'draft' || !run.hero || !run.offer.includes(cardId)) {
    return run;
  }
  const picks = [...run.picks, cardId];
  if (picks.length >= db.rules.deckSize) {
    return { ...run, picks, offer: [], status: 'ready' };
  }
  const rng: RngHolder = { rng: run.rng };
  const offer = draftOffer(db, colorsOf(db, run.hero), picks, rng);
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
  const rng: RngHolder = { rng: hashSeed(run.startedAt, 'opponent', game) };
  const main = pickRandom(rng, CORE_ELEMENTS) ?? 'fire';
  const secondary =
    pickRandom(
      rng,
      SECONDARY_ELEMENTS.filter((element) => element !== main),
    ) ?? 'water';
  const late = run.wins >= ARENA_MAX_WINS - LATE_RUN_WINS_LEFT;
  return {
    heroId: heroIdFor(main),
    secondary,
    cards: draftDeck(db, { main, secondary }, rng),
    difficulty: late ? harderOf(run.difficulty) : run.difficulty,
  };
}

export interface MatchResult {
  opponentHero: string;
  opponentName: string;
  won: boolean;
}

export function recordResult(run: ArenaRun, result: MatchResult): ArenaRun {
  const wins = run.wins + (result.won ? 1 : 0);
  const losses = run.losses + (result.won ? 0 : 1);
  return {
    ...run,
    wins,
    losses,
    history: [
      ...run.history,
      { opponent: result.opponentName, heroId: result.opponentHero, won: result.won },
    ],
    status: wins >= ARENA_MAX_WINS || losses >= ARENA_MAX_LOSSES ? 'done' : 'ready',
  };
}
