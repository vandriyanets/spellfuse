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
  for (const entry of history) {
    let group = groups.at(-1);
    if (entry.kind === 'turn' || !group || group.turn !== entry.turn) {
      group = { key: entry.id, turn: entry.turn, player: entry.player, start: null, entries: [] };
      groups.push(group);
    }
    if (entry.kind === 'turn') {
      group.start = entry;
    } else {
      group.entries.push(entry);
    }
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

/** Adds one effect to the totals, from the acting player's point of view. */
function addEffect(totals: Summary, effect: HistoryEntry['effects'][number], actor: PlayerId): void {
  const own = effect.side === actor;
  const amount = effect.amount ?? 0;
  if (effect.kind === 'damage' || effect.kind === 'fatigue') {
    if (own) {
      totals.taken += amount;
    } else {
      totals.dealt += amount;
    }
  } else if (effect.kind === 'heal') {
    totals.healed += amount;
  } else if (effect.kind === 'death') {
    if (own) {
      totals.ownDeaths++;
    } else {
      totals.theirDeaths++;
    }
  }
}

/** Pure: totals for the small chips on a history row. */
export function summarize(entry: HistoryEntry): Summary {
  const totals: Summary = { dealt: 0, taken: 0, healed: 0, theirDeaths: 0, ownDeaths: 0 };
  for (const effect of entry.effects) {
    addEffect(totals, effect, entry.player);
  }
  return totals;
}
