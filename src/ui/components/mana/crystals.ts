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
export function manaCrystals(mana: Mana, cap: number, preview?: number | null): Crystal[] {
  const slots = Math.max(cap, mana.mana);
  const unlocked = mana.maxMana - mana.locked;
  const cost = preview ?? 0;
  const nextMax = Math.min(cap, mana.maxMana + 1);
  return Array.from({ length: slots }, (_, slot) => {
    let state: CrystalState;
    if (slot < mana.mana) {
      state = slot >= mana.mana - cost ? 'spend' : 'full';
    } else if (slot < cost) {
      state = 'short';
    } else if (slot < unlocked) {
      state = 'spent';
    } else if (slot < mana.maxMana) {
      state = 'locked';
    } else {
      state = 'socket';
    }
    const warn = mana.lockNext > 0 && slot >= nextMax - mana.lockNext && slot < nextMax;
    return { state, warn };
  });
}
