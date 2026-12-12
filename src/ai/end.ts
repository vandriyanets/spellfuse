import type { Action } from '../engine/types';

/** The "end my turn" action, the AI's default choice. */
export const END: Action = { type: 'endTurn' };
