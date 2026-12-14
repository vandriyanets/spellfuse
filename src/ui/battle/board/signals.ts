import type { BoardSignal } from '../../../content/schema';
import type { GameEvent, PlayerId } from '../../../engine/types';

/** Damage at or above this in one action startles the field (bats scatter, ripples spread). */
const BIG_HIT = 4;

/** What the battlefield should react to in the events of one action. */
export function boardSignals(events: GameEvent[], human: PlayerId): BoardSignal[] {
  const out = new Set<BoardSignal>();
  let damage = 0;
  for (const e of events) {
    if (e.t === 'damage') damage += e.amount;
    if (e.t === 'death') damage += 2;
    if (e.t === 'turn') out.add('turn');
    if (e.t === 'gameOver' && e.winner === human) out.add('win');
  }
  if (damage >= BIG_HIT) out.add('impact');
  return [...out];
}

type Listener = (s: BoardSignal) => void;
const listeners = new Set<Listener>();

/** The store sends signals here; ambient effects listen. */
export const boardBus = {
  emit(signals: BoardSignal[]) {
    for (const s of signals) for (const l of listeners) l(s);
  },
  listen(l: Listener) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
};
