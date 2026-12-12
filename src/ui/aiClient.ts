import { type AIConfig, chooseAction } from '../ai/ai';
import { getDB } from '../content/db';
import type { Action, GameState } from '../engine/types';

let worker: Worker | null = null;
let failed = false;
let nextId = 1;
const pending = new Map<number, (a: Action) => void>();

function getWorker(): Worker | null {
  if (failed) return null;
  if (!worker) {
    try {
      worker = new Worker(new URL('../ai/ai.worker.ts', import.meta.url), { type: 'module' });
      worker.onmessage = (e: MessageEvent<{ id: number; action: Action }>) => {
        pending.get(e.data.id)?.(e.data.action);
        pending.delete(e.data.id);
      };
      worker.onerror = () => {
        failed = true;
        for (const [, resolve] of pending) resolve({ type: 'endTurn' });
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
  const w = getWorker();
  if (!w) return Promise.resolve(chooseAction(getDB(), view, cfg));
  const id = nextId++;
  return new Promise((resolve) => {
    pending.set(id, resolve);
    w.postMessage({ id, view, cfg });
  });
}
