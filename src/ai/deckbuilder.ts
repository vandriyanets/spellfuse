import { budgetFor, cardScore } from '../balance/score';
import type { ContentDB } from '../content/db';
import type { CardDef, Element } from '../content/schema';
import { type RngHolder, random } from '../engine/rng';

/** Target number of cards per mana bucket (0-1, 2, 3, 4, 5, 6, 7+), summing to 30. */
export const CURVE_TARGET = [4, 7, 6, 5, 3, 3, 2];
export const bucketOf = (cost: number) => Math.min(Math.max(cost, 1), 7) - 1;

/** How much the draft/deck AI likes a card, independent of the deck so far. */
export function cardPriority(db: ContentDB, def: CardDef, main: Element, secondary: Element): number {
  let p = cardScore(db, def) - budgetFor(def.cost, def.rarity) + (def.rarity === 'common' ? 0 : 0.6);
  if (def.element === main) p += 0.8;
  else if (def.element === secondary) p += 0.4;
  if (def.type === 'spell') p += 0.4; // fusion fodder
  if (def.type === 'glyph') p -= 0.6;
  if (def.type === 'weapon') p += 0.8; // the hero swings it every turn
  if (def.cost >= 7) p -= 0.5;
  return p;
}

/** Score of adding `def` to a partial deck (curve, unit/spell balance). */
export function fitScore(db: ContentDB, deck: CardDef[], def: CardDef, main: Element, secondary: Element) {
  const buckets = new Array(7).fill(0);
  let units = 0;
  let spells = 0;
  let glyphs = 0;
  let weapons = 0;
  for (const c of deck) {
    buckets[bucketOf(c.cost)]++;
    if (c.type === 'unit') units++;
    else if (c.type === 'spell') spells++;
    else if (c.type === 'weapon') weapons++;
    else glyphs++;
  }
  const b = bucketOf(def.cost);
  const progress = deck.length / 30;
  let fit = cardPriority(db, def, main, secondary);
  fit += (CURVE_TARGET[b]! * progress - buckets[b]) * 0.8;
  if (def.type === 'unit' && units < 15 * progress) fit += 0.8;
  if (def.type === 'spell' && spells < 11 * progress) fit += 0.6;
  if (def.type === 'glyph' && glyphs >= 2) fit -= 3;
  if (def.type === 'weapon' && weapons >= 5) fit -= 3;
  if (def.type !== 'unit' && def.type !== 'weapon' && units < 13 && deck.length > 20) fit -= 2;
  return fit;
}

export function allowedCards(db: ContentDB, main: Element, secondary: Element) {
  return db.pool.filter((c) => c.element === main || c.element === secondary || c.element === 'arcane');
}

/** Greedy deck construction with an optional random jitter for variety. */
export function buildDeck(
  db: ContentDB,
  main: Element,
  secondary: Element,
  opts: { rng?: RngHolder; jitter?: number } = {},
): string[] {
  const pool = allowedCards(db, main, secondary);
  const deck: CardDef[] = [];
  const copies = new Map<string, number>();
  const max = (c: CardDef) => (c.rarity === 'legendary' ? db.rules.maxLegendaryCopies : db.rules.maxCopies);
  while (deck.length < db.rules.deckSize) {
    let best: CardDef | null = null;
    let bestFit = -Infinity;
    for (const c of pool) {
      if ((copies.get(c.id) ?? 0) >= max(c)) continue;
      let f = fitScore(db, deck, c, main, secondary);
      if (opts.rng && opts.jitter) f += (random(opts.rng) - 0.5) * opts.jitter;
      if (f > bestFit) {
        bestFit = f;
        best = c;
      }
    }
    if (!best) break;
    deck.push(best);
    copies.set(best.id, (copies.get(best.id) ?? 0) + 1);
  }
  return deck.sort((a, b) => a.cost - b.cost || a.name.localeCompare(b.name)).map((c) => c.id);
}

/** Problems with a deck for a given hero (empty = legal). */
export function deckProblems(db: ContentDB, heroId: string, secondary: Element, cards: string[]): string[] {
  const out: string[] = [];
  const hero = db.heroes.get(heroId);
  if (!hero) return [`Unknown hero ${heroId}`];
  if (cards.length !== db.rules.deckSize)
    out.push(`Deck has ${cards.length} cards, needs ${db.rules.deckSize}`);
  const counts = new Map<string, number>();
  for (const id of cards) counts.set(id, (counts.get(id) ?? 0) + 1);
  for (const [id, n] of counts) {
    const c = db.cards.get(id);
    if (!c) {
      out.push(`Unknown card ${id}`);
      continue;
    }
    if (c.token) out.push(`${id} is a token`);
    if (c.type === 'weapon' && !hero.wieldsWeapons) out.push(`${hero.name} cannot wield ${id}`);
    if (![hero.element, secondary, 'arcane'].includes(c.element))
      out.push(`${id} is not ${hero.element}/${secondary}/arcane`);
    const max = c.rarity === 'legendary' ? db.rules.maxLegendaryCopies : db.rules.maxCopies;
    if (n > max) out.push(`${id} x${n} (max ${max})`);
  }
  return out;
}
