import type { Element } from '../../../content/schema';
import type { PlayerId } from '../../../engine/types';
import { db, HUMAN } from '../../store';
import { useBattle } from '../BattleContext';

/**
 * off: not this player's moment (an empty enemy Altar, the mulligan, game over).
 * idle: waiting for the first spell. charged: a spell waits for a partner. spent: fused this turn.
 */
export type AltarState = 'off' | 'idle' | 'charged' | 'spent';

export interface FusedPair {
  first: Element;
  second: Element;
  reaction?: string;
}

export interface AltarView {
  state: AltarState;
  /** Whose Altar is shown: the active player's. */
  owner: PlayerId;
  mine: boolean;
  /** charged: the waiting spell. */
  charge?: { cardId: string; element: Element };
  /** spent: the pair that fused this turn and its Reaction's name. */
  fused?: FusedPair;
}

/** The Fusion Altar of the player whose turn it is. */
export function useAltarView(): AltarView {
  const { game, battle } = useBattle();
  const owner = game.active;
  const mine = owner === HUMAN;
  if (game.phase !== 'main') {
    return { state: 'off', owner, mine };
  }
  const player = game.players[owner];
  if (player.altar) {
    return { state: 'charged', owner, mine, charge: player.altar };
  }
  if (player.fusionsThisTurn >= db.rules.fusionsPerTurn) {
    const entry = battle.history.findLast(
      (each) => each.kind === 'fusion' && each.player === owner && each.turn === game.turn,
    );
    const [first, second] = (entry?.cards ?? []).map((cardId) => db.cards.get(cardId)?.element);
    const fused = first && second ? { first, second, reaction: entry?.reaction } : undefined;
    return { state: 'spent', owner, mine, fused };
  }
  return { state: mine ? 'idle' : 'off', owner, mine };
}
