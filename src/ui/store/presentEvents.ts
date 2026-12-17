import type { ContentDB } from '../../content/db';
import type { GameEvent, GameState, PlayerId, TargetRef } from '../../engine/types';
import { tu } from '../../i18n/core';
import { buildHistory } from './history/build';
import { reactionName } from './history/context';
import { type Pacing, STAGE_MS, stageFor } from './history/stage';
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

function floaterFor(e: GameEvent, id: number): Floater | null {
  const unit = (uid: number): TargetRef => ({ kind: 'unit', uid });
  switch (e.t) {
    case 'damage':
      return { id, ref: e.target, text: `-${e.amount}`, kind: 'damage' };
    case 'heal':
      return { id, ref: e.target, text: `+${e.amount}`, kind: 'heal' };
    case 'armor':
      return { id, ref: { kind: 'hero', player: e.player }, text: `+${e.amount}🛡`, kind: 'armor' };
    case 'barrier':
      return { id, ref: unit(e.unit), text: tu('float.blocked'), kind: 'status' };
    case 'freeze':
      return { id, ref: unit(e.unit), text: tu('float.frozen'), kind: 'status' };
    case 'hush':
      return { id, ref: unit(e.unit), text: tu('float.hushed'), kind: 'status' };
    case 'weaponBreak':
      return { id, ref: { kind: 'hero', player: e.player }, text: tu('float.broke'), kind: 'status' };
    default:
      return null;
  }
}

function bannerFor(db: ContentDB, e: GameEvent, id: number): Banner | null {
  const card = (cid: string) => db.cards.get(cid);
  switch (e.t) {
    case 'ascend':
      return { id, title: tu('banner.ascend'), subtitle: reactionName(db, e.reaction), element: 'arcane' };
    case 'glyph':
      return {
        id,
        title: tu('banner.glyph'),
        subtitle: card(e.cardId)?.name,
        element: card(e.cardId)?.element,
      };
    case 'countered':
      return { id, title: tu('banner.countered'), element: 'water' };
    default:
      return null;
  }
}

/**
 * Pure: turn one action's engine events into history entries, stage spotlights, floating
 * numbers, a banner and an attack lunge. `before` / `after` are the states around the action.
 */
export function presentEvents(
  db: ContentDB,
  before: GameState,
  after: GameState,
  events: GameEvent[],
  human: PlayerId,
  nextId: () => number,
  pacing: Pacing = 'normal',
): Presentation {
  const out: Presentation = {
    floaters: [],
    history: [],
    stage: [],
    banner: null,
    lunge: null,
    heroLunge: null,
  };
  for (const e of events) {
    const floater = floaterFor(e, nextId());
    if (floater) out.floaters.push(floater);
    if (e.t === 'attack') out.lunge = e.attacker;
    if (e.t === 'heroAttack') out.heroLunge = e.player;
    const banner = bannerFor(db, e, nextId());
    if (banner) out.banner = banner;
  }
  out.history = buildHistory(db, before, after, events, human, nextId);
  out.stage = stageFor(out.history, human, pacing, out.banner, nextId);
  // The wheel turning gets its own splash: one per action, for the season it ended on.
  const turned = events.findLast((e) => e.t === 'season');
  const entry = out.history.findLast((h) => h.player === turned?.player) ?? out.history.at(-1);
  if (turned?.t === 'season' && entry)
    out.stage.push({
      id: nextId(),
      type: 'season',
      season: turned.season,
      entry,
      ms: STAGE_MS.season[pacing],
    });
  // A banner raised by a spotlighted card is stamped onto that card instead.
  if (out.stage.some((x) => x.stamp)) out.banner = null;
  return out;
}
