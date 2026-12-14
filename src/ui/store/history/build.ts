import type { ContentDB } from '../../../content/db';
import type { GameEvent, GameState, PlayerId, TargetRef } from '../../../engine/types';
import type { HistoryEntry } from '../types';
import { cardName, type HistoryCtx, makeCtx, reactionName, refLabel, unitInfo } from './context';
import { effectFor } from './effects';

type Lead = Omit<HistoryEntry, 'id' | 'turn' | 'effects'>;

/** The glyph a player just set, if it is theirs to see (the opponent's stays face down). */
function newGlyph(c: HistoryCtx, pid: PlayerId): string[] {
  if (pid !== c.human) return [];
  const had = new Set(c.before.players[pid].glyphs.map((g) => g.uid));
  const g = c.after.players[pid].glyphs.find((x) => !had.has(x.uid));
  return g ? [g.cardId] : [];
}

function attackTarget(c: HistoryCtx, t: TargetRef) {
  return t.kind === 'hero'
    ? { label: refLabel(c, t), heroId: c.before.players[t.player].heroId }
    : { label: refLabel(c, t), cardId: unitInfo(c, t.uid)?.cardId };
}

/** Events that start a new history entry (one player action, or a turn start). */
function leadFor(c: HistoryCtx, e: GameEvent): Lead | null {
  switch (e.t) {
    case 'turn':
      return { kind: 'turn', player: e.player, cards: [], heroId: c.after.players[e.player].heroId };
    case 'play':
      return { kind: 'play', player: e.player, cards: [e.cardId] };
    case 'cast':
      return { kind: 'cast', player: e.player, cards: [e.cardId], overcharge: e.overcharge };
    case 'fusion':
      return {
        kind: 'fusion',
        player: e.player,
        cards: [e.a, e.b],
        reaction: reactionName(c.db, e.reaction),
      };
    case 'infuse': {
      const u = unitInfo(c, e.unit);
      const target = {
        label: u ? cardName(c, u.cardId) : refLabel(c, { kind: 'unit', uid: e.unit }),
        cardId: u?.cardId,
      };
      return { kind: 'infuse', player: e.player, cards: [e.cardId], target };
    }
    case 'glyphSet':
      return { kind: 'glyphSet', player: e.player, cards: newGlyph(c, e.player) };
    case 'power':
      return { kind: 'power', player: e.player, cards: [], heroId: e.heroId };
    case 'attack': {
      const a = unitInfo(c, e.attacker);
      return {
        kind: 'attack',
        player: e.player,
        cards: a ? [a.cardId] : [],
        target: attackTarget(c, e.target),
      };
    }
    case 'heroAttack': {
      const w = c.before.players[e.player].weapon;
      const heroId = c.before.players[e.player].heroId;
      return {
        kind: 'attack',
        player: e.player,
        cards: w ? [w.cardId] : [],
        heroId,
        target: attackTarget(c, e.target),
      };
    }
    case 'equip':
      return e.fromHand ? { kind: 'equip', player: e.player, cards: [e.cardId] } : null;
    default:
      return null;
  }
}

/**
 * Pure: group one action's engine events into history entries. Each player action (or turn
 * start) leads an entry and the events after it become its effects. Effects before any lead
 * (end-of-turn triggers) get an "end of turn" entry of their own.
 */
export function buildHistory(
  db: ContentDB,
  before: GameState,
  after: GameState,
  events: GameEvent[],
  human: PlayerId,
  nextId: () => number,
): HistoryEntry[] {
  const c = makeCtx(db, before, after, events, human);
  const out: HistoryEntry[] = [];
  let cur: HistoryEntry | null = null;
  let turn = before.turn;
  // Mulligan redraws happen before the first turn: not part of the story.
  let settingUp = before.phase === 'mulligan';
  for (const e of events) {
    if (e.t === 'turn') {
      turn = e.turn;
      settingUp = false;
    }
    if (settingUp) continue;
    const lead = leadFor(c, e);
    if (lead) {
      cur = { id: nextId(), turn, effects: [], ...lead };
      out.push(cur);
      continue;
    }
    const fx = effectFor(c, e);
    if (!fx) continue;
    if (!cur) {
      cur = { id: nextId(), turn, kind: 'dusk', player: before.active, cards: [], effects: [] };
      out.push(cur);
    }
    cur.effects.push({ id: nextId(), ...fx });
  }
  return out;
}
