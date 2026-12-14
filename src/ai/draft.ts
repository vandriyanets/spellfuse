import type { ContentDB } from '../content/db';
import type { CardDef, Element, Rarity } from '../content/schema';
import { pickRandom, type RngHolder, random } from '../engine/rng';
import { allowedCards, fitScore } from './deckbuilder';

/** Chance of each rarity for an arena pick (the 3 options share one rarity). */
export const RARITY_ODDS: [Rarity, number][] = [
  ['legendary', 0.015],
  ['epic', 0.065],
  ['rare', 0.2],
  ['common', 0.72],
];

export const ELEMENT_WEIGHTS = { main: 0.4, secondary: 0.3, arcane: 0.3 };

export function rollRarity(rng: RngHolder): Rarity {
  let r = random(rng);
  for (const [rarity, p] of RARITY_ODDS) {
    if (r < p) return rarity;
    r -= p;
  }
  return 'common';
}

/** Three distinct card options of one rarity, weighted toward the hero's main element. */
export function draftOffer(
  db: ContentDB,
  main: Element,
  secondary: Element,
  picks: string[],
  rng: RngHolder,
): string[] {
  const order: Rarity[] = ['legendary', 'epic', 'rare', 'common'];
  const allowed = allowedCards(db, main, secondary).filter(
    (c) => !(c.rarity === 'legendary' && picks.includes(c.id)),
  );
  // Fall back to a lower rarity when too few cards of the rolled one remain.
  let ri = order.indexOf(rollRarity(rng));
  let pool = allowed.filter((c) => c.rarity === order[ri]);
  while (pool.length < 3 && ri < order.length - 1) pool = allowed.filter((c) => c.rarity === order[++ri]);
  const byElement = (el: Element) => pool.filter((c) => c.element === el);
  // A smaller element (Nature has 12 cards) is offered less often, so its cards don't repeat endlessly.
  const size = (el: Element) => db.pool.filter((c) => c.element === el).length;
  const wMain = ELEMENT_WEIGHTS.main * Math.min(1, size(main) / Math.max(1, size(secondary)));
  const total = wMain + ELEMENT_WEIGHTS.secondary + ELEMENT_WEIGHTS.arcane;
  const offer: CardDef[] = [];
  for (let slot = 0; slot < 3; slot++) {
    const r = random(rng) * total;
    const el = r < wMain ? main : r < wMain + ELEMENT_WEIGHTS.secondary ? secondary : 'arcane';
    const choices = byElement(el).filter((c) => !offer.includes(c));
    const fallback = pool.filter((c) => !offer.includes(c));
    const pick = pickRandom(rng, choices.length ? choices : fallback);
    if (pick) offer.push(pick);
  }
  return offer.map((c) => c.id);
}

/** The draft AI's choice among the offered cards. */
export function aiPick(
  db: ContentDB,
  main: Element,
  secondary: Element,
  picks: string[],
  offer: string[],
): string {
  const deck = picks.map((id) => db.cards.get(id)!).filter(Boolean);
  let best = offer[0]!;
  let bestFit = -Infinity;
  for (const id of offer) {
    const f = fitScore(db, deck, db.cards.get(id)!, main, secondary);
    if (f > bestFit) {
      bestFit = f;
      best = id;
    }
  }
  return best;
}

/** A complete 30-card AI draft. */
export function draftDeck(db: ContentDB, main: Element, secondary: Element, rng: RngHolder): string[] {
  const picks: string[] = [];
  while (picks.length < db.rules.deckSize)
    picks.push(aiPick(db, main, secondary, picks, draftOffer(db, main, secondary, picks, rng)));
  return picks;
}
