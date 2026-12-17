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
import { getDB } from '../src/content/db';
import type { CoreElement, DeckDef, SecondaryElement } from '../src/content/schema';
import { hashSeed } from '../src/engine/rng';
import { winRate } from '../src/sim/matchups';

const db = getDB();
const tune = process.argv.includes('--tune');
const argValue = (name: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
};
const only = argValue('only');
const existing = JSON.parse(readFileSync('content/decks.json', 'utf8')) as DeckDef[];
const specs: {
  id: string;
  name: string;
  main: CoreElement;
  secondary: SecondaryElement;
  description: string;
}[] = [
  {
    id: 'wildfire-run',
    name: 'Wildfire Run',
    main: 'fire',
    secondary: 'air',
    description: 'Fast and fiery: Swift units, burn spells and Wildfire fusions.',
  },
  {
    id: 'kiln-and-clay',
    name: 'Kiln & Clay',
    main: 'fire',
    secondary: 'earth',
    description: 'Sturdy Guardians hold the line while Magma fusions scorch the board.',
  },
  {
    id: 'kettle-brew',
    name: 'Kettle Brew',
    main: 'water',
    secondary: 'fire',
    description: 'Spell-heavy control: Steam fusions, freezes and card draw.',
  },
  {
    id: 'frostwind',
    name: 'Frostwind',
    main: 'water',
    secondary: 'air',
    description: 'Tempo and tricks: freeze, bounce and Frost fusions.',
  },
  {
    id: 'bramble-marsh',
    name: 'Bramble Marsh',
    main: 'earth',
    secondary: 'water',
    description: 'Growing Guardians and Bloom healing. Outlast, then overwhelm.',
  },
  {
    id: 'dust-devils',
    name: 'Dust Devils',
    main: 'air',
    secondary: 'earth',
    description: 'Flood the board with Wisps and Stonelings, then Sandstorm.',
  },
  {
    id: 'thornwood-vanguard',
    name: 'Thornwood Vanguard',
    main: 'nature',
    secondary: 'fire',
    description: 'Bramwell takes up his blades: weapons, honeybees and Brushfire fusions.',
  },
  {
    id: 'silk-and-frost',
    name: 'Silk & Frost',
    main: 'silk',
    secondary: 'water',
    description:
      'Moira spins her web: freeze the enemy, wrap your units in Cocoons, feast on what is frozen.',
  },
  {
    id: 'turning-year',
    name: 'Turning Year',
    main: 'harvest',
    secondary: 'earth',
    description:
      'Hazel waits for her season: Perennials and Guardians outlast the winter and come back in spring.',
  },
  {
    id: 'bonfire-night',
    name: 'Bonfire Night',
    main: 'harvest',
    secondary: 'fire',
    description:
      'Hazel races the seasons: Midsummer Flares in Summer, Geese in Autumn, and Arcane tricks in between.',
  },
];

const decks: DeckDef[] = specs.map((s) => ({
  id: s.id,
  name: s.name,
  hero: `hero-${s.main}`,
  secondary: s.secondary,
  description: s.description,
  // With --only, keep the other decks as they are.
  cards:
    only && only !== s.id
      ? (existing.find((d) => d.id === s.id)?.cards ?? [])
      : buildDeck(db, s.main, s.secondary),
}));

if (tune) {
  const CANDIDATES = Number(argValue('candidates') ?? 10);
  const GAMES = 40;
  const PASSES = Number(argValue('passes') ?? 3);
  for (let pass = 0; pass < PASSES; pass++) {
    for (let i = 0; i < decks.length; i++) {
      const spec = specs[i]!;
      if (only && only !== spec.id) continue;
      const others = decks.filter((_, j) => j !== i);
      let best = decks[i]!;
      let bestWr = winRate(db, best, others, GAMES, pass * 100 + i);
      for (let c = 0; c < CANDIDATES; c++) {
        const rng = { rng: hashSeed('deck', spec.id, pass, c) };
        const cand = {
          ...best,
          cards: buildDeck(db, spec.main, spec.secondary, { rng, jitter: Number(argValue('jitter') ?? 3) }),
        };
        const wr = winRate(db, cand, others, GAMES, pass * 100 + i);
        if (Math.abs(wr - 0.5) < Math.abs(bestWr - 0.5)) {
          best = cand;
          bestWr = wr;
        }
      }
      decks[i] = best;
      console.log(`pass ${pass + 1} ${spec.name.padEnd(14)} ${(100 * bestWr).toFixed(1)}%`);
    }
  }
}

writeFileSync('content/decks.json', `${JSON.stringify(decks, null, 2)}\n`);
console.log(`wrote ${decks.length} decks`);
