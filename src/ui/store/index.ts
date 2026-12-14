import { create } from 'zustand';
import { createArenaSlice } from './arenaSlice';
import { createBattleSlice } from './battleSlice';
import { createDraftSlice } from './draftSlice';
import { createNavigationSlice } from './navigationSlice';
import { createPresentationSlice } from './presentationSlice';
import { createSettingsSlice } from './settingsSlice';
import type { State } from './types';

export { AI, db, HUMAN } from './constants';
export { applySound, reducedMotion } from './settingsSlice';
export type * from './types';
export { BOARD_SIZES } from './types';

/** The single UI store, composed of one slice per concern. */
export const useStore = create<State>()((...a) => ({
  ...createNavigationSlice(...a),
  ...createSettingsSlice(...a),
  ...createBattleSlice(...a),
  ...createDraftSlice(...a),
  ...createPresentationSlice(...a),
  ...createArenaSlice(...a),
}));
