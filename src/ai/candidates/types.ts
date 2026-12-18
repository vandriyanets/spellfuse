import type { CardDef } from '../../content/schema';
import type { CardInst } from '../../engine/types';

export interface CandidateOptions {
  /** Targets tried per card. */
  targetLimit: number;
  /** Targets tried for each half of a fusion (pairs multiply quickly). */
  fusionTargetLimit: number;
  /** Targets tried for a Reaction. */
  reactionTargetLimit: number;
}

export const DEFAULT_CANDIDATE_OPTIONS: CandidateOptions = {
  targetLimit: 6,
  fusionTargetLimit: 2,
  reactionTargetLimit: 2,
};

/** A card in the active player's hand with its definition. */
export interface KnownCard {
  inst: CardInst;
  def: CardDef;
}

/**
 * A few strong Reactions the AI tries for Arcane + Arcane (Prism), which allows any Reaction.
 * Fusing and infusing try different lists (see docs/CODE_REVIEW.md: open question).
 */
export const FUSION_PRISMS = ['fire+fire', 'water+water', 'earth+earth', 'fire+earth'];
export const INFUSION_PRISMS = ['fire+fire', 'water+water', 'fire+earth', 'water+air'];
