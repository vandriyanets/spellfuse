/// <reference lib="webworker" />
import { getDB } from '../content/db';
import type { Action, GameState } from '../engine/types';
import { type AIConfig, chooseAction } from '.';
import { END } from './end';

const db = getDB();

interface Request {
  id: number;
  view: GameState;
  cfg: AIConfig;
}

self.onmessage = (event: MessageEvent<Request>) => {
  const { id, view, cfg } = event.data;
  let action: Action;
  try {
    action = chooseAction(db, view, cfg);
  } catch (error) {
    // A broken search must not freeze the game: report it and end the AI's turn.
    console.error('AI failed to choose an action; ending its turn', error);
    action = END;
  }
  // `self` is typed as a Window because the DOM lib is loaded too; in this file it is the worker scope.
  (self as unknown as Worker).postMessage({ id, action });
};
