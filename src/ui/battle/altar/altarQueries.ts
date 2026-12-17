import { CORE_ELEMENTS, type Element, type ReactionDef } from '../../../content/schema';
import { canFuse, reactionFor, reactionKeyFor, spellFusionCost } from '../../../engine';
import type { CardInst, GameState } from '../../../engine/types';
import { db, HUMAN } from '../../store';
import { hasTargets } from '../chips';

/** Every element a spell on the Altar can pair with: the core elements, then Arcane (the wildcard). */
const PARTNERS: Element[] = [...CORE_ELEMENTS, 'arcane'];

export interface AltarCombo {
  /** The Reaction key (`fire+water`, or `prism`). */
  key: string;
  /** The partner element that names the pair (Arcane joins the pair it stands in for). */
  partner: Element;
  /** The pair's Reaction; null for Arcane + Arcane (Prism: choose any Reaction). */
  reaction: ReactionDef | null;
  /** Your hand spells of the partner element that can fuse right now, with their fused cost. */
  ready: { inst: CardInst; cost: number }[];
}

/** What a hand spell costs cast as a fusion with your Altar, or null when it can't fuse right now. */
export function altarFuseCost(s: GameState, inst: CardInst): number | null {
  const p = s.players[HUMAN];
  const def = db.cards.get(inst.cardId);
  if (!p.altar || p.fusionsThisTurn >= db.rules.fusionsPerTurn || !def || !canFuse(def)) return null;
  const cost = spellFusionCost(db, p, inst);
  return cost <= p.mana && hasTargets(s, def.effects, 'spell') ? cost : null;
}

/**
 * The Reaction each partner element makes with `element`, one entry per Reaction (Arcane is a
 * wildcard, so a Fire Altar's Arcane spells join Fire + Fire). Pairs your hand can fuse now come first.
 */
export function altarCombos(s: GameState, element: Element): AltarCombo[] {
  const hand = s.players[HUMAN].hand;
  const byKey = new Map<string, AltarCombo>();
  for (const partner of PARTNERS) {
    const key = reactionKeyFor(element, partner);
    const ready = hand.flatMap((inst) => {
      if (db.cards.get(inst.cardId)?.element !== partner) return [];
      const cost = altarFuseCost(s, inst);
      return cost === null ? [] : [{ inst, cost }];
    });
    const same = byKey.get(key);
    if (same) same.ready.push(...ready);
    else byKey.set(key, { key, partner, reaction: reactionFor(db, key), ready });
  }
  const combos = [...byKey.values()];
  return [...combos.filter((c) => c.ready.length), ...combos.filter((c) => !c.ready.length)];
}

/** An element's color from the content (for two-color effects, where `data-el` gives only one). */
export const elementColor = (el: Element) => db.elements.elements[el]?.color ?? '#c99a3d';
