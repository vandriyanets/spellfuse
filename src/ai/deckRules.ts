import type { ContentDB } from '../content/db';
import type { CardDef, Element, HeroDef } from '../content/schema';
import { maxCopiesOf } from './deckbuilder';

interface DeckOwner {
  hero: HeroDef;
  secondary: Element;
}

function cardProblems(
  db: ContentDB,
  card: CardDef,
  copies: number,
  { hero, secondary }: DeckOwner,
): string[] {
  const problems: string[] = [];
  if (card.token) {
    problems.push(`${card.id} is a token`);
  }
  if (card.type === 'weapon' && !hero.wieldsWeapons) {
    problems.push(`${hero.name} cannot wield ${card.id}`);
  }
  if (![hero.element, secondary, 'arcane'].includes(card.element)) {
    problems.push(`${card.id} is not ${hero.element}/${secondary}/arcane`);
  }
  const max = maxCopiesOf(db, card);
  if (copies > max) {
    problems.push(`${card.id} x${copies} (max ${max})`);
  }
  return problems;
}

/** Problems with a deck for a given hero (empty = legal). */
export function deckProblems(db: ContentDB, heroId: string, secondary: Element, cards: string[]): string[] {
  const hero = db.heroes.get(heroId);
  if (!hero) {
    return [`Unknown hero ${heroId}`];
  }
  const problems: string[] = [];
  if (cards.length !== db.rules.deckSize) {
    problems.push(`Deck has ${cards.length} cards, needs ${db.rules.deckSize}`);
  }
  const counts = new Map<string, number>();
  for (const id of cards) {
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  for (const [id, copies] of counts) {
    const card = db.cards.get(id);
    if (card) {
      problems.push(...cardProblems(db, card, copies, { hero, secondary }));
    } else {
      problems.push(`Unknown card ${id}`);
    }
  }
  return problems;
}
