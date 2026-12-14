import type { PlayerState } from '../../../engine/types';

/**
 * full    available this turn (bonus mana above the max counts too)
 * spend   available, and the previewed cost would use it
 * short   the previewed cost needs it, but it isn't available
 * spent   used this turn
 * locked  locked this turn by Overcharge
 * socket  not earned yet (the max grows by one each turn)
 */
export type CrystalState = 'full' | 'spend' | 'short' | 'spent' | 'locked' | 'socket';

export interface Crystal {
  state: CrystalState;
  /** Will be locked next turn by Overcharge. */
  warn: boolean;
}

type Mana = Pick<PlayerState, 'mana' | 'maxMana' | 'locked' | 'lockNext'>;

/** One entry per crystal slot, left to right. `preview` is a cost being considered. */
export function manaCrystals(p: Mana, cap: number, preview?: number | null): Crystal[] {
  const slots = Math.max(cap, p.mana);
  const unlocked = p.maxMana - p.locked;
  const cost = preview ?? 0;
  const nextMax = Math.min(cap, p.maxMana + 1);
  return Array.from({ length: slots }, (_, i) => {
    let state: CrystalState;
    if (i < p.mana) state = i >= p.mana - cost ? 'spend' : 'full';
    else if (i < cost) state = 'short';
    else if (i < unlocked) state = 'spent';
    else if (i < p.maxMana) state = 'locked';
    else state = 'socket';
    const warn = p.lockNext > 0 && i >= nextMax - p.lockNext && i < nextMax;
    return { state, warn };
  });
}
