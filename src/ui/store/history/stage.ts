import type { PlayerId } from '../../../engine/types';
import type { Banner, EntryKind, HistoryEntry, StageItem } from '../types';

export type Pacing = 'slow' | 'normal' | 'fast';

/** How long each spotlight stays on the table, per AI speed setting. */
export const STAGE_MS: Record<'turn' | 'season' | 'mine' | 'theirs', Record<Pacing, number>> = {
  turn: { slow: 1300, normal: 1100, fast: 700 },
  season: { slow: 1500, normal: 1200, fast: 750 },
  mine: { slow: 1000, normal: 800, fast: 550 },
  theirs: { slow: 1900, normal: 1450, fast: 900 },
};

/** Opponent actions are all revealed; your own units and glyphs are already in plain sight. */
const SHOWN: Record<'mine' | 'theirs', EntryKind[]> = {
  mine: ['cast', 'fusion', 'infuse', 'power'],
  theirs: ['play', 'cast', 'fusion', 'infuse', 'power', 'glyphSet', 'equip'],
};

export interface StageViewer {
  human: PlayerId;
  pacing: Pacing;
  nextId: () => number;
}

/** Pure: pick the entries of one action that the table should spotlight, in order. */
export function stageFor(
  entries: HistoryEntry[],
  { human, pacing, nextId }: StageViewer,
  banner: Banner | null,
): StageItem[] {
  const out: StageItem[] = [];
  for (const entry of entries) {
    if (entry.kind === 'turn') {
      out.push({ id: nextId(), type: 'turn', entry, ms: STAGE_MS.turn[pacing] });
      continue;
    }
    const side = entry.player === human ? 'mine' : 'theirs';
    if (SHOWN[side].includes(entry.kind)) {
      out.push({ id: nextId(), type: 'card', entry, ms: STAGE_MS[side][pacing] });
    }
  }
  const lastCard = out.findLast((item) => item.type === 'card');
  if (banner && lastCard) {
    lastCard.stamp = banner.title;
  }
  return out;
}
