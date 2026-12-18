import type { BoardSignal } from '../../../content/schema';
import type { GameEvent, PlayerId } from '../../../engine/types';

/** Damage at or above this in one action startles the field (bats scatter, ripples spread). */
const BIG_HIT = 4;
/** A unit fainting counts as this much damage. */
const FAINT_WEIGHT = 2;

/** What the battlefield should react to in the events of one action. */
export function boardSignals(events: GameEvent[], human: PlayerId): BoardSignal[] {
  const signals = new Set<BoardSignal>();
  let damage = 0;
  for (const event of events) {
    if (event.type === 'damage') {
      damage += event.amount;
    }
    if (event.type === 'death') {
      damage += FAINT_WEIGHT;
    }
    if (event.type === 'turn') {
      signals.add('turn');
    }
    if (event.type === 'gameOver' && event.winner === human) {
      signals.add('win');
    }
  }
  if (damage >= BIG_HIT) {
    signals.add('impact');
  }
  return [...signals];
}

type Listener = (signal: BoardSignal) => void;
const listeners = new Set<Listener>();

/** The store sends signals here; ambient effects listen. */
export const boardBus = {
  emit(signals: BoardSignal[]): void {
    for (const signal of signals) {
      for (const listener of listeners) {
        listener(signal);
      }
    }
  },
  listen(listener: Listener): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
