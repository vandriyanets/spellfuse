import type { Element } from '../../../content/schema';
import type { PlayerId } from '../../../engine/types';
import { db, HUMAN } from '../../store';
import { useBattle } from '../BattleContext';

/**
 * off: not this player's moment (an empty enemy Altar, the mulligan, game over).
 * idle: waiting for the first spell. charged: a spell waits for a partner. spent: fused this turn.
 */
export type AltarState = 'off' | 'idle' | 'charged' | 'spent';

export interface AltarView {
  state: AltarState;
  /** Whose Altar is shown: the active player's. */
  owner: PlayerId;
  mine: boolean;
  /** charged: the waiting spell. */
  charge?: { cardId: string; element: Element };
  /** spent: the pair that fused this turn and its Reaction's name. */
  fused?: { a: Element; b: Element; reaction?: string };
}

/** The Fusion Altar of the player whose turn it is. */
export function useAltarView(): AltarView {
  const { game, battle } = useBattle();
  const owner = game.active;
  const mine = owner === HUMAN;
  if (game.phase !== 'main') return { state: 'off', owner, mine };
  const p = game.players[owner];
  if (p.altar) return { state: 'charged', owner, mine, charge: p.altar };
  if (p.fusionsThisTurn >= db.rules.fusionsPerTurn) {
    const entry = battle.history.findLast(
      (h) => h.kind === 'fusion' && h.player === owner && h.turn === game.turn,
    );
    const [a, b] = (entry?.cards ?? []).map((id) => db.cards.get(id)?.element);
    return { state: 'spent', owner, mine, fused: a && b ? { a, b, reaction: entry?.reaction } : undefined };
  }
  return { state: mine ? 'idle' : 'off', owner, mine };
}
