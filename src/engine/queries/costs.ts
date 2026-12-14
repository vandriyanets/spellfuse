import type { ContentDB } from '../../content/db';
import type { Element, ReactionDef } from '../../content/schema';
import type { CardInst, PlayerState } from '../types';

export function costOf(db: ContentDB, inst: CardInst): number {
  const def = db.cards.get(inst.cardId);
  if (!def) return 99;
  return def.cost + (inst.echo ? db.rules.echoCostIncrease : 0);
}

/** Mana actually paid for a single spell (applies the pending spell discount). */
export function spellCost(db: ContentDB, p: PlayerState, inst: CardInst) {
  return Math.max(0, costOf(db, inst) - p.spellDiscount);
}

export function fusionCost(db: ContentDB, p: PlayerState, a: CardInst, b: CardInst) {
  return Math.max(0, costOf(db, a) + costOf(db, b) - db.rules.fusionDiscount - p.spellDiscount);
}

export const ELEMENT_ORDER: Element[] = ['fire', 'water', 'earth', 'air', 'nature', 'silk'];

/** Reaction key for two elements. Arcane is a wildcard; Arcane+Arcane is 'prism' (choose any). */
export function reactionKeyFor(a: Element, b: Element): string {
  if (a === 'arcane' && b === 'arcane') return 'prism';
  const x = a === 'arcane' ? b : a;
  const y = b === 'arcane' ? a : b;
  const [p, q] = ELEMENT_ORDER.indexOf(x) <= ELEMENT_ORDER.indexOf(y) ? [x, y] : [y, x];
  return `${p}+${q}`;
}

export function reactionFor(db: ContentDB, key: string, prism?: string): ReactionDef | null {
  if (key === 'prism') return prism ? (db.elements.reactions[prism] ?? null) : null;
  return db.elements.reactions[key] ?? null;
}
