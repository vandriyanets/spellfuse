import type { StoreApi } from 'zustand';
import { END } from '../../ai/end';
import { viewFor } from '../../engine';
import { requestAIAction } from '../aiClient';
import { AI } from './constants';
import { AI_DELAY } from './settingsSlice';
import type { State } from './types';

/** An AI turn never needs this many actions; past `FORCE_END_AFTER` its next action is replaced by ending the turn. */
const MAX_AI_ACTIONS = 80;
const FORCE_END_AFTER = 60;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

type Store = Pick<StoreApi<State>, 'getState' | 'setState'>;

/** Is battle `battleId` still on, with the AI to act? */
function aiToAct(store: Store, battleId: number): boolean {
  const battle = store.getState().battle;
  return !!battle && battle.id === battleId && battle.game.phase === 'main' && battle.game.active === AI;
}

/** Waits for the table, asks the AI and applies its action. False when the battle changed meanwhile. */
async function playOneAction(store: Store, battleId: number, step: number): Promise<boolean> {
  const get = store.getState;
  // Let the opponent's last card (or the turn splash) finish its spotlight first.
  await Promise.all([sleep(AI_DELAY[get().settings.aiSpeed]), get().whenStageIdle()]);
  const current = get().battle;
  if (!current || current.id !== battleId) {
    return false;
  }
  const chosen = await requestAIAction(viewFor(current.game, AI), { difficulty: current.config.difficulty });
  if (get().battle?.id !== battleId) {
    return false;
  }
  const action = step >= FORCE_END_AFTER ? END : chosen;
  if (get().applyGameAction(action)) {
    get().applyGameAction(END);
  }
  return true;
}

/** Plays the AI's turn one paced action at a time; stops if the battle changes or ends. */
export async function runAITurn(store: Store): Promise<void> {
  const { getState: get, setState: set } = store;
  const start = get().battle;
  if (!start || start.aiThinking) {
    return;
  }
  const battleId = start.id;
  set({ battle: { ...start, aiThinking: true } });
  try {
    for (let step = 0; step < MAX_AI_ACTIONS && aiToAct(store, battleId); step++) {
      if (!(await playOneAction(store, battleId, step))) {
        return;
      }
    }
  } finally {
    const battle = get().battle;
    if (battle && battle.id === battleId) {
      set({ battle: { ...battle, aiThinking: false } });
    }
  }
}
