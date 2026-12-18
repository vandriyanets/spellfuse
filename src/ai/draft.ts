import { type ContentDB, cardOf } from '../content/db';
import type { CardDef, Element, Rarity } from '../content/schema';
import { pickRandom, type RngHolder, random } from '../engine/rng';
import { allowedCards, type DeckColors, fitScore } from './deckbuilder';

/** Cards offered per arena pick. */
export const ARENA_OFFER_SIZE = 3;

/** Chance of each rarity for an arena pick (the options of one pick share one rarity). */
export const RARITY_ODDS: Record<Rarity, number> = {
  legendary: 0.015,
  epic: 0.065,
  rare: 0.2,
  common: 0.72,
};

export const ELEMENT_WEIGHTS = { main: 0.4, secondary: 0.3, arcane: 0.3 };

/** Rarities from rarest to most common: an offer falls back down this list. */
const RARITY_FALLBACK: Rarity[] = ['legendary', 'epic', 'rare', 'common'];

export function rollRarity(rng: RngHolder): Rarity {
  let roll = random(rng);
  for (const rarity of RARITY_FALLBACK) {
    const chance = RARITY_ODDS[rarity];
    if (roll < chance) {
      return rarity;
    }
    roll -= chance;
  }
  return 'common';
}

/** Cards of the rolled rarity, falling back to a lower rarity when too few of it remain. */
function offerPool(allowed: CardDef[], rng: RngHolder): CardDef[] {
  let rarityIndex = RARITY_FALLBACK.indexOf(rollRarity(rng));
  let pool = allowed.filter((card) => card.rarity === RARITY_FALLBACK[rarityIndex]);
  while (pool.length < ARENA_OFFER_SIZE && rarityIndex < RARITY_FALLBACK.length - 1) {
    rarityIndex++;
    pool = allowed.filter((card) => card.rarity === RARITY_FALLBACK[rarityIndex]);
  }
  return pool;
}

interface ElementOdds {
  main: number;
  secondary: number;
  total: number;
}

/** A smaller element (Nature has 12 cards) is offered less often, so its cards don't repeat endlessly. */
function elementOdds(db: ContentDB, colors: DeckColors): ElementOdds {
  const size = (element: Element) => db.pool.filter((card) => card.element === element).length;
  const main = ELEMENT_WEIGHTS.main * Math.min(1, size(colors.main) / Math.max(1, size(colors.secondary)));
  return {
    main,
    secondary: ELEMENT_WEIGHTS.secondary,
    total: main + ELEMENT_WEIGHTS.secondary + ELEMENT_WEIGHTS.arcane,
  };
}

function rollElement(rng: RngHolder, colors: DeckColors, odds: ElementOdds): Element {
  const roll = random(rng) * odds.total;
  if (roll < odds.main) {
    return colors.main;
  }
  return roll < odds.main + odds.secondary ? colors.secondary : 'arcane';
}

/** Distinct card options of one rarity, weighted toward the hero's main element. */
export function draftOffer(db: ContentDB, colors: DeckColors, picks: string[], rng: RngHolder): string[] {
  const allowed = allowedCards(db, colors).filter(
    (card) => !(card.rarity === 'legendary' && picks.includes(card.id)),
  );
  const pool = offerPool(allowed, rng);
  const odds = elementOdds(db, colors);
  const offer: CardDef[] = [];
  for (let slot = 0; slot < ARENA_OFFER_SIZE; slot++) {
    const element = rollElement(rng, colors, odds);
    const unoffered = pool.filter((card) => !offer.includes(card));
    const ofElement = unoffered.filter((card) => card.element === element);
    const pick = pickRandom(rng, ofElement.length ? ofElement : unoffered);
    if (pick) {
      offer.push(pick);
    }
  }
  return offer.map((card) => card.id);
}

/** The draft AI's choice among the offered cards. */
export function aiPick(db: ContentDB, colors: DeckColors, picks: string[], offer: string[]): string {
  const deck = picks.map((id) => cardOf(db, id));
  let best = offer[0];
  if (best === undefined) {
    throw new Error('The draft offered no cards');
  }
  let bestFit = Number.NEGATIVE_INFINITY;
  for (const id of offer) {
    const fit = fitScore(db, deck, cardOf(db, id), colors);
    if (fit > bestFit) {
      bestFit = fit;
      best = id;
    }
  }
  return best;
}

/** A complete AI draft of a full deck. */
export function draftDeck(db: ContentDB, colors: DeckColors, rng: RngHolder): string[] {
  const picks: string[] = [];
  while (picks.length < db.rules.deckSize) {
    picks.push(aiPick(db, colors, picks, draftOffer(db, colors, picks, rng)));
  }
  return picks;
}
