import type { StoreApi } from 'zustand';
import { viewFor } from '../../engine';
import { requestAIAction } from '../aiClient';
import { AI } from './constants';
import { AI_DELAY } from './settingsSlice';
import type { State } from './types';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Plays the AI's turn one paced action at a time; stops if the battle changes or ends. */
export async function runAITurn({
  getState: get,
  setState: set,
}: Pick<StoreApi<State>, 'getState' | 'setState'>) {
  const start = get().battle;
  if (!start || start.aiThinking) return;
  const myId = start.id;
  set({ battle: { ...start, aiThinking: true } });
  try {
    for (let guard = 0; guard < 80; guard++) {
      const b = get().battle;
      if (!b || b.id !== myId || b.game.phase !== 'main' || b.game.active !== AI) break;
      // Let the opponent's last card (or the turn splash) finish its spotlight first.
      await Promise.all([sleep(AI_DELAY[get().settings.aiSpeed]), get().whenStageIdle()]);
      const cur = get().battle;
      if (!cur || cur.id !== myId) return;
      let action = await requestAIAction(viewFor(cur.game, AI), { difficulty: cur.config.difficulty });
      if (get().battle?.id !== myId) return;
      if (guard >= 60) action = { type: 'endTurn' };
      if (get().applyGameAction(action)) get().applyGameAction({ type: 'endTurn' });
    }
  } finally {
    const b = get().battle;
    if (b && b.id === myId) set({ battle: { ...b, aiThinking: false } });
  }
}
