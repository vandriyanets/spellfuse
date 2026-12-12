/// <reference lib="webworker" />
import { getDB } from '../content/db';
import type { Action, GameState } from '../engine/types';
import { type AIConfig, chooseAction } from './ai';

const db = getDB();

self.onmessage = (e: MessageEvent<{ id: number; view: GameState; cfg: AIConfig }>) => {
  const { id, view, cfg } = e.data;
  let action: Action;
  try {
    action = chooseAction(db, view, cfg);
  } catch {
    action = { type: 'endTurn' };
  }
  (self as unknown as Worker).postMessage({ id, action });
};
