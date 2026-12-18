import { budgetFor, cardScore } from '../balance/score';
import type { ContentDB } from '../content/db';
import type { CardDef, Element } from '../content/schema';
import { type RngHolder, random } from '../engine/rng';
import { DECK_WEIGHT, JITTER_CENTRE } from './weights';

/** A deck's two elements (Arcane is always allowed too). */
export interface DeckColors {
  main: Element;
  secondary: Element;
}

/** Target number of cards per mana bucket, summing to the deck size. */
const CURVE = { oneOrLess: 4, two: 7, three: 6, four: 5, five: 3, six: 3, sevenOrMore: 2 } as const;
export const CURVE_TARGET: readonly number[] = Object.values(CURVE);
export const bucketOf = (cost: number): number => Math.min(Math.max(cost, 1), CURVE_TARGET.length) - 1;

/** How much the draft/deck AI likes a card, independent of the deck so far. */
export function cardPriority(db: ContentDB, def: CardDef, colors: DeckColors): number {
  const rarityBonus = def.rarity === 'common' ? 0 : DECK_WEIGHT.nonCommonBonus;
  let priority = cardScore(db, def) - budgetFor(def.cost, def.rarity) + rarityBonus;
  if (def.element === colors.main) {
    priority += DECK_WEIGHT.mainElement;
  } else if (def.element === colors.secondary) {
    priority += DECK_WEIGHT.secondaryElement;
  }
  const typeBonus = {
    spell: DECK_WEIGHT.spell,
    glyph: DECK_WEIGHT.glyph,
    weapon: DECK_WEIGHT.weapon,
    unit: 0,
  };
  if (def.type !== 'unit') {
    priority += typeBonus[def.type];
  }
  if (def.cost >= DECK_WEIGHT.expensiveCost) {
    priority += DECK_WEIGHT.expensive;
  }
  return priority;
}

interface DeckShape {
  buckets: number[];
  counts: Record<CardDef['type'], number>;
}

function shapeOf(deck: CardDef[]): DeckShape {
  const buckets: number[] = CURVE_TARGET.map(() => 0);
  const counts = { unit: 0, spell: 0, glyph: 0, weapon: 0 };
  for (const card of deck) {
    const bucket = bucketOf(card.cost);
    buckets[bucket] = (buckets[bucket] ?? 0) + 1;
    counts[card.type]++;
  }
  return { buckets, counts };
}

interface Building {
  shape: DeckShape;
  deckLength: number;
  progress: number;
}

/** Adds the bonuses and penalties for the deck's unit/spell/glyph/weapon balance to `fit`, in order. */
function withTypeFit(fit: number, def: CardDef, { shape, deckLength, progress }: Building): number {
  const { counts } = shape;
  let adjusted = fit;
  if (def.type === 'unit' && counts.unit < DECK_WEIGHT.unitTarget * progress) {
    adjusted += DECK_WEIGHT.unitShortBonus;
  }
  if (def.type === 'spell' && counts.spell < DECK_WEIGHT.spellTarget * progress) {
    adjusted += DECK_WEIGHT.spellShortBonus;
  }
  if (def.type === 'glyph' && counts.glyph >= DECK_WEIGHT.maxGlyphs) {
    adjusted += DECK_WEIGHT.tooMany;
  }
  if (def.type === 'weapon' && counts.weapon >= DECK_WEIGHT.maxWeapons) {
    adjusted += DECK_WEIGHT.tooMany;
  }
  const lateWithFewUnits = counts.unit < DECK_WEIGHT.minUnits && deckLength > DECK_WEIGHT.lateDeckSize;
  if (def.type !== 'unit' && def.type !== 'weapon' && lateWithFewUnits) {
    adjusted += DECK_WEIGHT.fewUnits;
  }
  return adjusted;
}

/** Score of adding `def` to a partial deck (curve, unit/spell balance). */
export function fitScore(db: ContentDB, deck: CardDef[], def: CardDef, colors: DeckColors): number {
  const shape = shapeOf(deck);
  const bucket = bucketOf(def.cost);
  const progress = deck.length / db.rules.deckSize;
  let fit = cardPriority(db, def, colors);
  fit += ((CURVE_TARGET[bucket] ?? 0) * progress - (shape.buckets[bucket] ?? 0)) * DECK_WEIGHT.curveGap;
  return withTypeFit(fit, def, { shape, deckLength: deck.length, progress });
}

export function allowedCards(db: ContentDB, colors: DeckColors): CardDef[] {
  const allowed = new Set<Element>([colors.main, colors.secondary, 'arcane']);
  return db.pool.filter((card) => allowed.has(card.element));
}

export const maxCopiesOf = (db: ContentDB, card: CardDef): number =>
  card.rarity === 'legendary' ? db.rules.maxLegendaryCopies : db.rules.maxCopies;

export interface BuildOptions {
  rng?: RngHolder;
  /** Random noise added to each card's fit, for variety. */
  jitter?: number;
}

interface BuildContext {
  db: ContentDB;
  colors: DeckColors;
  options: BuildOptions;
}

/** The card that fits the deck best right now (null when every card is at its copy limit). */
function bestNextCard(
  { db, colors, options }: BuildContext,
  pool: CardDef[],
  deck: CardDef[],
  copies: Map<string, number>,
): CardDef | null {
  let best: CardDef | null = null;
  let bestFit = Number.NEGATIVE_INFINITY;
  for (const card of pool) {
    if ((copies.get(card.id) ?? 0) >= maxCopiesOf(db, card)) {
      continue;
    }
    let fit = fitScore(db, deck, card, colors);
    if (options.rng && options.jitter) {
      fit += (random(options.rng) - JITTER_CENTRE) * options.jitter;
    }
    if (fit > bestFit) {
      bestFit = fit;
      best = card;
    }
  }
  return best;
}

/** Greedy deck construction with an optional random jitter for variety. */
export function buildDeck(db: ContentDB, colors: DeckColors, options: BuildOptions = {}): string[] {
  const pool = allowedCards(db, colors);
  const deck: CardDef[] = [];
  const copies = new Map<string, number>();
  while (deck.length < db.rules.deckSize) {
    const best = bestNextCard({ db, colors, options }, pool, deck, copies);
    if (!best) {
      break;
    }
    deck.push(best);
    copies.set(best.id, (copies.get(best.id) ?? 0) + 1);
  }
  return deck
    .sort((left, right) => left.cost - right.cost || left.name.localeCompare(right.name))
    .map((card) => card.id);
}
