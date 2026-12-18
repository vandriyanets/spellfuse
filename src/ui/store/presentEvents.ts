import type { ContentDB } from '../../content/db';
import type { GameEvent, PlayerId, TargetRef } from '../../engine/types';
import { tUi } from '../../i18n/core';
import { buildHistory } from './history/build';
import { type ActionRecord, reactionName } from './history/context';
import { STAGE_MS, type StageViewer, stageFor } from './history/stage';
import type { Banner, Floater, HistoryEntry, StageItem } from './types';

export interface Presentation {
  floaters: Floater[];
  history: HistoryEntry[];
  /** Turn splashes and played cards to spotlight on the table, in order. */
  stage: StageItem[];
  /** The last banner-worthy event (ascension, glyph, counter) not already shown on stage. */
  banner: Banner | null;
  /** The unit that attacked last, for the lunge animation. */
  lunge: number | null;
  /** The hero that swung a weapon last, for the same animation on the portrait. */
  heroLunge: PlayerId | null;
}

const unitRef = (uid: number): TargetRef => ({ kind: 'unit', uid });
const heroRef = (player: PlayerId): TargetRef => ({ kind: 'hero', player });

function floaterFor(event: GameEvent, id: number): Floater | null {
  switch (event.type) {
    case 'damage':
      return { id, ref: event.target, text: `-${event.amount}`, kind: 'damage' };
    case 'heal':
      return { id, ref: event.target, text: `+${event.amount}`, kind: 'heal' };
    case 'armor':
      return { id, ref: heroRef(event.player), text: `+${event.amount}🛡`, kind: 'armor' };
    case 'barrier':
      return { id, ref: unitRef(event.unit), text: tUi('float.blocked'), kind: 'status' };
    case 'freeze':
      return { id, ref: unitRef(event.unit), text: tUi('float.frozen'), kind: 'status' };
    case 'hush':
      return { id, ref: unitRef(event.unit), text: tUi('float.hushed'), kind: 'status' };
    case 'weaponBreak':
      return { id, ref: heroRef(event.player), text: tUi('float.broke'), kind: 'status' };
    default:
      return null;
  }
}

function bannerFor(db: ContentDB, event: GameEvent, id: number): Banner | null {
  switch (event.type) {
    case 'ascend':
      return {
        id,
        title: tUi('banner.ascend'),
        subtitle: reactionName(db, event.reaction),
        element: 'arcane',
      };
    case 'glyph': {
      const card = db.cards.get(event.cardId);
      return { id, title: tUi('banner.glyph'), subtitle: card?.name, element: card?.element };
    }
    case 'countered':
      return { id, title: tUi('banner.countered'), element: 'water' };
    default:
      return null;
  }
}

/** The wheel turning gets its own splash: one per action, for the season it ended on. */
function seasonSplash(record: ActionRecord, history: HistoryEntry[], viewer: StageViewer): StageItem | null {
  const turned = record.events.findLast((event) => event.type === 'season');
  if (turned?.type !== 'season') {
    return null;
  }
  const entry = history.findLast((each) => each.player === turned.player) ?? history.at(-1);
  if (!entry) {
    return null;
  }
  return {
    id: viewer.nextId(),
    type: 'season',
    season: turned.season,
    entry,
    ms: STAGE_MS.season[viewer.pacing],
  };
}

/**
 * Pure: turn one action's engine events into history entries, stage spotlights, floating
 * numbers, a banner and an attack lunge. `record.before` / `record.after` are the states around the action.
 */
export function presentEvents(db: ContentDB, record: ActionRecord, viewer: StageViewer): Presentation {
  const shown: Presentation = {
    floaters: [],
    history: [],
    stage: [],
    banner: null,
    lunge: null,
    heroLunge: null,
  };
  for (const event of record.events) {
    const floater = floaterFor(event, viewer.nextId());
    if (floater) {
      shown.floaters.push(floater);
    }
    if (event.type === 'attack') {
      shown.lunge = event.attacker;
    }
    if (event.type === 'heroAttack') {
      shown.heroLunge = event.player;
    }
    shown.banner = bannerFor(db, event, viewer.nextId()) ?? shown.banner;
  }
  shown.history = buildHistory(db, record, viewer);
  shown.stage = stageFor(shown.history, viewer, shown.banner);
  const splash = seasonSplash(record, shown.history, viewer);
  if (splash) {
    shown.stage.push(splash);
  }
  // A banner raised by a spotlighted card is stamped onto that card instead.
  if (shown.stage.some((item) => item.stamp)) {
    shown.banner = null;
  }
  return shown;
}
