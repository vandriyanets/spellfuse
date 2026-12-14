import type { PlayerId } from '../../../engine/types';
import type { HistoryEntry } from '../../store';

export interface TurnGroup {
  key: number;
  turn: number;
  player: PlayerId;
  /** The turn-start entry (draws, dawn triggers), when there is one. */
  start: HistoryEntry | null;
  entries: HistoryEntry[];
}

/** Pure: split the history into one group per turn, in order. */
export function groupByTurn(history: HistoryEntry[]): TurnGroup[] {
  const groups: TurnGroup[] = [];
  for (const e of history) {
    let g = groups.at(-1);
    if (e.kind === 'turn' || !g || g.turn !== e.turn) {
      g = { key: e.id, turn: e.turn, player: e.player, start: null, entries: [] };
      groups.push(g);
    }
    if (e.kind === 'turn') g.start = e;
    else g.entries.push(e);
  }
  return groups;
}

export interface Summary {
  /** Damage dealt to the other side. */
  dealt: number;
  /** Damage taken by the acting side (counter-attacks, glyphs). */
  taken: number;
  healed: number;
  /** Units that fainted, per side. */
  theirDeaths: number;
  ownDeaths: number;
}

/** Pure: totals for the small chips on a history row. */
export function summarize(e: HistoryEntry): Summary {
  const s: Summary = { dealt: 0, taken: 0, healed: 0, theirDeaths: 0, ownDeaths: 0 };
  for (const fx of e.effects) {
    const own = fx.side === e.player;
    if (fx.kind === 'damage' || fx.kind === 'fatigue') {
      if (own) s.taken += fx.amount ?? 0;
      else s.dealt += fx.amount ?? 0;
    }
    if (fx.kind === 'heal') s.healed += fx.amount ?? 0;
    if (fx.kind === 'death') {
      if (own) s.ownDeaths++;
      else s.theirDeaths++;
    }
  }
  return s;
}
