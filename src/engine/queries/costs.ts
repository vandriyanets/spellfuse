import type { ContentDB } from '../../content/db';
import type { CardDef, Element, ReactionDef } from '../../content/schema';
import { CORE_ELEMENTS } from '../../content/schema/constants';
import type { CardInst, PlayerState } from '../types';

/** The cost of a card the database doesn't know: more than any mage can ever pay. */
export const UNAFFORDABLE_COST = 99;

export function costOf(db: ContentDB, inst: CardInst): number {
  const def = db.cards.get(inst.cardId);
  if (!def) {
    return UNAFFORDABLE_COST;
  }
  return def.cost + (inst.echo ? db.rules.echoCostIncrease : 0);
}

/** Mana actually paid for a single spell (applies the pending spell discount). */
export function spellCost(db: ContentDB, player: PlayerState, inst: CardInst): number {
  return Math.max(0, costOf(db, inst) - player.spellDiscount);
}

export function fusionCost(db: ContentDB, player: PlayerState, first: CardInst, second: CardInst): number {
  const fullCost = costOf(db, first) + costOf(db, second);
  return Math.max(0, fullCost - db.rules.fusionDiscount - player.spellDiscount);
}

/** Mana paid for a spell cast as the second half of a fusion (it fuses with the Altar). */
export function spellFusionCost(db: ContentDB, player: PlayerState, inst: CardInst): number {
  return Math.max(0, spellCost(db, player, inst) - db.rules.fusionDiscount);
}

/** Whether a card can take part in a fusion at all (0-cost helpers such as Spark can't). */
export const canFuse = (def: CardDef): boolean => def.type === 'spell' && !def.noFuse && def.cost > 0;

/** Pair keys list their elements in this order (matches the keys in content/elements.json). */
export const PAIR_KEY_ORDER: readonly Element[] = CORE_ELEMENTS;

/** The Reaction key Arcane + Arcane makes: the caster chooses any Reaction. */
export const PRISM_KEY = 'prism';

/** Reaction key for two elements. Arcane is a wildcard; Arcane+Arcane is 'prism' (choose any). */
export function reactionKeyFor(firstElement: Element, secondElement: Element): string {
  if (firstElement === 'arcane' && secondElement === 'arcane') {
    return PRISM_KEY;
  }
  const left = firstElement === 'arcane' ? secondElement : firstElement;
  const right = secondElement === 'arcane' ? firstElement : secondElement;
  const inOrder = PAIR_KEY_ORDER.indexOf(left) <= PAIR_KEY_ORDER.indexOf(right);
  return inOrder ? `${left}+${right}` : `${right}+${left}`;
}

export function reactionFor(db: ContentDB, key: string, prism?: string): ReactionDef | null {
  if (key === PRISM_KEY) {
    return prism ? (db.elements.reactions[prism] ?? null) : null;
  }
  return db.elements.reactions[key] ?? null;
}
