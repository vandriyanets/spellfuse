import type { ContentDB } from '../../../content/db';
import type { GameEvent, PlayerId, TargetRef } from '../../../engine/types';
import type { HistoryEntry } from '../types';
import {
  type ActionRecord,
  cardName,
  type HistoryCtx,
  makeCtx,
  reactionName,
  refLabel,
  unitInfo,
} from './context';
import { effectFor } from './effects';

type Lead = Omit<HistoryEntry, 'id' | 'turn' | 'effects'>;

/** Who reads the history, and how its entries get ids. */
export interface HistoryViewer {
  human: PlayerId;
  nextId: () => number;
}

/** The glyph a player just set, if it is theirs to see (the opponent's stays face down). */
function newGlyph(ctx: HistoryCtx, pid: PlayerId): string[] {
  if (pid !== ctx.human) {
    return [];
  }
  const had = new Set(ctx.before.players[pid].glyphs.map((glyph) => glyph.uid));
  const added = ctx.after.players[pid].glyphs.find((glyph) => !had.has(glyph.uid));
  return added ? [added.cardId] : [];
}

function attackTarget(ctx: HistoryCtx, target: TargetRef): HistoryEntry['target'] {
  return target.kind === 'hero'
    ? { label: refLabel(ctx, target), heroId: ctx.before.players[target.player].heroId }
    : { label: refLabel(ctx, target), cardId: unitInfo(ctx, target.uid)?.cardId };
}

function infuseLead(ctx: HistoryCtx, event: Extract<GameEvent, { type: 'infuse' }>): Lead {
  const unit = unitInfo(ctx, event.unit);
  const label = unit ? cardName(ctx, unit.cardId) : refLabel(ctx, { kind: 'unit', uid: event.unit });
  return {
    kind: 'infuse',
    player: event.player,
    cards: [event.cardId],
    target: { label, cardId: unit?.cardId },
  };
}

function attackLead(ctx: HistoryCtx, event: Extract<GameEvent, { type: 'attack' | 'heroAttack' }>): Lead {
  const target = attackTarget(ctx, event.target);
  if (event.type === 'attack') {
    const attacker = unitInfo(ctx, event.attacker);
    return { kind: 'attack', player: event.player, cards: attacker ? [attacker.cardId] : [], target };
  }
  const { weapon, heroId } = ctx.before.players[event.player];
  return { kind: 'attack', player: event.player, cards: weapon ? [weapon.cardId] : [], heroId, target };
}

/** Events that start a new history entry (one player action, or a turn start). */
function leadFor(ctx: HistoryCtx, event: GameEvent): Lead | null {
  switch (event.type) {
    case 'turn':
      return {
        kind: 'turn',
        player: event.player,
        cards: [],
        heroId: ctx.after.players[event.player].heroId,
      };
    case 'play':
      return { kind: 'play', player: event.player, cards: [event.cardId] };
    case 'cast':
      return { kind: 'cast', player: event.player, cards: [event.cardId], overcharge: event.overcharge };
    case 'fusion': {
      const reaction = reactionName(ctx.db, event.reaction);
      return { kind: 'fusion', player: event.player, cards: [event.first, event.second], reaction };
    }
    case 'infuse':
      return infuseLead(ctx, event);
    case 'glyphSet':
      return { kind: 'glyphSet', player: event.player, cards: newGlyph(ctx, event.player) };
    case 'power':
      return { kind: 'power', player: event.player, cards: [], heroId: event.heroId };
    case 'attack':
    case 'heroAttack':
      return attackLead(ctx, event);
    case 'equip':
      return event.fromHand ? { kind: 'equip', player: event.player, cards: [event.cardId] } : null;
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
  record: ActionRecord,
  { human, nextId }: HistoryViewer,
): HistoryEntry[] {
  const ctx = makeCtx(db, record, human);
  const entries: HistoryEntry[] = [];
  let current: HistoryEntry | null = null;
  let turn = record.before.turn;
  // Mulligan redraws happen before the first turn: not part of the story.
  let settingUp = record.before.phase === 'mulligan';
  for (const event of record.events) {
    if (event.type === 'turn') {
      turn = event.turn;
      settingUp = false;
    }
    const lead = settingUp ? null : leadFor(ctx, event);
    const effect = settingUp || lead ? null : effectFor(ctx, event);
    if (lead) {
      current = { id: nextId(), turn, effects: [], ...lead };
      entries.push(current);
    } else if (effect) {
      if (!current) {
        current = { id: nextId(), turn, kind: 'dusk', player: record.before.active, cards: [], effects: [] };
        entries.push(current);
      }
      current.effects.push({ id: nextId(), ...effect });
    }
  }
  return entries;
}
