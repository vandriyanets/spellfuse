import { type AIConfig, chooseAction } from '../ai';
import { getDB } from '../content/db';
import type { Action, GameState } from '../engine/types';

let worker: Worker | null = null;
let failed = false;
let nextId = 1;
const pending = new Map<number, (action: Action) => void>();

function getWorker(): Worker | null {
  if (failed) {
    return null;
  }
  if (!worker) {
    try {
      worker = new Worker(new URL('../ai/ai.worker.ts', import.meta.url), { type: 'module' });
      worker.onmessage = (event: MessageEvent<{ id: number; action: Action }>) => {
        pending.get(event.data.id)?.(event.data.action);
        pending.delete(event.data.id);
      };
      worker.onerror = () => {
        failed = true;
        for (const [, resolve] of pending) {
          resolve({ type: 'endTurn' });
        }
        pending.clear();
      };
    } catch {
      failed = true;
      return null;
    }
  }
  return worker;
}

/** Ask the AI (in a Web Worker when available) for its next action. */
export function requestAIAction(view: GameState, cfg: AIConfig): Promise<Action> {
  const aiWorker = getWorker();
  if (!aiWorker) {
    return Promise.resolve(chooseAction(getDB(), view, cfg));
  }
  const id = nextId++;
  return new Promise((resolve) => {
    pending.set(id, resolve);
    aiWorker.postMessage({ id, view, cfg });
  });
}
