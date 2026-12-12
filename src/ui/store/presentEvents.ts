import type { ContentDB } from '../../content/db';
import type { GameEvent, GameState, PlayerId, TargetRef } from '../../engine/types';
import { tu } from '../../i18n/core';
import { describeEvent } from '../battle/log';
import type { Banner, Floater, LogEntry } from './types';

export interface Presentation {
  floaters: Floater[];
  log: LogEntry[];
  /** The last banner-worthy event (fusion, ascension, glyph, counter), if any. */
  banner: Banner | null;
  /** The unit that attacked last, for the lunge animation. */
  lunge: number | null;
}

const reactionName = (db: ContentDB, id: string) =>
  Object.values(db.elements.reactions).find((x) => x.id === id)?.name;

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
    default:
      return null;
  }
}

function bannerFor(db: ContentDB, e: GameEvent, id: number): Banner | null {
  const card = (cid: string) => db.cards.get(cid);
  switch (e.t) {
    case 'fusion':
      return {
        id,
        title: tu('banner.fusion', { reaction: reactionName(db, e.reaction) ?? e.reaction }),
        subtitle: `${card(e.a)?.name} + ${card(e.b)?.name}`,
        element: card(e.a)?.element,
      };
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

/** Pure: turn engine events into log lines, floating numbers, a banner and an attack lunge. */
export function presentEvents(
  db: ContentDB,
  game: GameState,
  events: GameEvent[],
  human: PlayerId,
  nextId: () => number,
): Presentation {
  const out: Presentation = { floaters: [], log: [], banner: null, lunge: null };
  for (const e of events) {
    const text = describeEvent(db, game, e, human);
    if (text) out.log.push({ id: nextId(), text, player: 'player' in e ? e.player : undefined });
    const floater = floaterFor(e, nextId());
    if (floater) out.floaters.push(floater);
    if (e.t === 'attack') out.lunge = e.attacker;
    const banner = bannerFor(db, e, nextId());
    if (banner) out.banner = banner;
  }
  return out;
}
