import type { CardDef, Effect, Element } from '../../content/schema';
import { canFuse, costOf, pickCandidates, pickSpecOf, type SourceKind, spellCost } from '../../engine';
import type { CardInst, GameState, PlayerState } from '../../engine/types';
import { db, HUMAN } from '../store';
import type { Draft } from './drafts';

export type { Translate } from '../../i18n/core';

/** What a hand card costs right now (spells use the spell-cost rules). */
export const handCost = (state: GameState, inst: CardInst) => {
  const def = db.cards.get(inst.cardId);
  return def?.type === 'spell' ? spellCost(db, state.players[HUMAN], inst) : costOf(db, inst);
};

/** Whether an effect list with a picked target has at least one valid target. */
export const hasTargets = (state: GameState, effects: Effect[], kind: SourceKind) => {
  const spec = pickSpecOf(effects);
  return (
    !spec || pickCandidates(db, state, spec.target, { pid: HUMAN, kind, filter: spec.filter }).length > 0
  );
};

/** Whether this spell would fuse with the Fusion Altar if cast now. */
export const fusesWithAltar = (player: PlayerState, def: CardDef): boolean =>
  !!player.altar && player.fusionsThisTurn < db.rules.fusionsPerTurn && canFuse(def);

export type ChipKind = 'play' | 'cast' | 'overcharge' | 'fuse' | 'infuse' | 'equip' | 'glyph';

/** One action offered for a selected hand card (drawn as an action rune). */
export interface ChipSpec {
  kind: ChipKind;
  /** Short name on the rune ("Cast"). */
  label: string;
  /** Full name for screen readers and tests ("Cast (2)"). */
  aria: string;
  cost: number;
  /** The cost before a discount, struck through next to `cost`. */
  was?: number;
  /** A second line: what else happens ("charges the Altar"). */
  note?: string;
  /** Why it can't be used right now. */
  disabled?: string;
  draft?: Draft;
  primary?: boolean;
  /** fuse: the Altar's element, then this spell's. */
  pair?: [Element, Element];
  /** fuse: the same fusion with Overcharge (the small ⚡ part of the rune). */
  alt?: { aria: string; draft: Draft; disabled?: string };
}
