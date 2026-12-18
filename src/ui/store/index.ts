import { create } from 'zustand';
import { createArenaSlice } from './arenaSlice';
import { createBattleSlice } from './battleSlice';
import { createDraftSlice } from './draftSlice';
import { createNavigationSlice } from './navigationSlice';
import { createPresentationSlice } from './presentationSlice';
import { createSettingsSlice } from './settingsSlice';
import type { State } from './types';

export { AI, db, HUMAN, sideOf } from './constants';
export { applySound, reducedMotion } from './settingsSlice';
export type * from './types';
export { BOARD_SIZES } from './types';

/** The single UI store, composed of one slice per concern. */
export const useStore = create<State>()((...args) => ({
  ...createNavigationSlice(...args),
  ...createSettingsSlice(...args),
  ...createBattleSlice(...args),
  ...createDraftSlice(...args),
  ...createPresentationSlice(...args),
  ...createArenaSlice(...args),
}));
