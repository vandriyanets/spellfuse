/**
 * Regenerates content/decks.json (the starter decks).
 *
 *   pnpm tsx scripts/build-decks.ts          # greedy build only
 *   pnpm tsx scripts/build-decks.ts --tune   # + simulation tuning toward 50% win rates
 *
 * Tuning: for each deck, try several jittered builds and keep the one whose win rate
 * against the other starter decks (Normal AI) is closest to 50%. Repeated for a few passes.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { buildDeck } from '../src/ai/deckbuilder';
import { getDB, heroIdFor } from '../src/content/db';
import type { DeckDef } from '../src/content/schema';
import { hashSeed } from '../src/engine/rng';
import { winRate } from '../src/sim/matchups';
import { DECK_SPECS, type DeckSpec } from './deckSpecs';
import { flagValue, hasFlag, wholeNumberFlag } from './lib/args';

/** Games per matchup when measuring a candidate build. */
const GAMES_PER_MATCHUP = 40;
const DEFAULT_CANDIDATES = 10;
const DEFAULT_PASSES = 3;
const DEFAULT_JITTER = 3;
/** The win rate a tuned deck aims for. */
const EVEN_WIN_RATE = 0.5;
/** Seeds of different passes and decks never overlap: pass × this + deck index. */
const SEED_STRIDE_PER_PASS = 100;
const PERCENT = 100;
const NAME_COLUMN = 14;

const db = getDB();
const only = flagValue('only');
const existing = JSON.parse(readFileSync('content/decks.json', 'utf8')) as DeckDef[];
const skipped = (spec: DeckSpec): boolean => !!only && only !== spec.id;

const decks: DeckDef[] = DECK_SPECS.map((spec) => ({
  id: spec.id,
  name: spec.name,
  hero: heroIdFor(spec.main),
  secondary: spec.secondary,
  description: spec.description,
  // With --only, keep the other decks as they are.
  cards: skipped(spec)
    ? (existing.find((deck) => deck.id === spec.id)?.cards ?? [])
    : buildDeck(db, { main: spec.main, secondary: spec.secondary }),
}));

const distanceFromEven = (rate: number): number => Math.abs(rate - EVEN_WIN_RATE);

/** The build of deck `index` closest to an even win rate, among jittered candidates. */
function tunedDeck(spec: DeckSpec, index: number, pass: number): { deck: DeckDef; rate: number } {
  const others = decks.filter((_, otherIndex) => otherIndex !== index);
  const options = { games: GAMES_PER_MATCHUP, salt: pass * SEED_STRIDE_PER_PASS + index };
  const current = decks[index];
  if (!current) {
    throw new Error(`No starter deck at index ${index}`);
  }
  let best: DeckDef = current;
  let bestRate = winRate(db, best, others, options);
  const jitter = wholeNumberFlag('jitter', DEFAULT_JITTER);
  for (let candidate = 0; candidate < wholeNumberFlag('candidates', DEFAULT_CANDIDATES); candidate++) {
    const rng = { rng: hashSeed('deck', spec.id, pass, candidate) };
    const cards = buildDeck(db, { main: spec.main, secondary: spec.secondary }, { rng, jitter });
    const tried: DeckDef = { ...best, cards };
    const rate = winRate(db, tried, others, options);
    if (distanceFromEven(rate) < distanceFromEven(bestRate)) {
      best = tried;
      bestRate = rate;
    }
  }
  return { deck: best, rate: bestRate };
}

if (hasFlag('tune')) {
  for (let pass = 0; pass < wholeNumberFlag('passes', DEFAULT_PASSES); pass++) {
    DECK_SPECS.forEach((spec, index) => {
      if (skipped(spec)) {
        return;
      }
      const { deck, rate } = tunedDeck(spec, index, pass);
      decks[index] = deck;
      console.log(`pass ${pass + 1} ${spec.name.padEnd(NAME_COLUMN)} ${(PERCENT * rate).toFixed(1)}%`);
    });
  }
}

writeFileSync('content/decks.json', `${JSON.stringify(decks, null, 2)}\n`);
console.log(`wrote ${decks.length} decks`);
