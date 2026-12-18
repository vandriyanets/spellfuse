import type { ContentDB } from '../content/db';
import { type Element, isElement } from '../content/schema';
import type { GameEvent, PlayerId } from '../engine/types';
import type { CueId } from './cues';

export interface CueCall {
  cue: CueId;
  delayMs: number;
  element?: Element;
}

type Cue = Omit<CueCall, 'delayMs'>;

/** After a swing, hits land a beat later, as the lunge connects. */
const IMPACT_MS = 140;
/** A unit faints a little after the hit that felled it. */
const FAINT_AFTER_HIT_MS = 200;
/** The turn chime plays first; the card drawn for the turn follows it. */
const DRAW_AFTER_TURN_MS = 350;
/** Most copies of one sound per action (an area spell hits many units at once). */
const PER_ACTION: Partial<Record<CueId, number>> = { hit: 3, 'card.draw': 2, faint: 2, summon: 2 };
const STAGGER_MS = 60;

/** Events whose sound never depends on the details. */
const PLAIN_CUES: Partial<Record<GameEvent['type'], CueId>> = {
  draw: 'card.draw',
  burn: 'card.burn',
  fatigue: 'fatigue',
  play: 'card.play',
  fusion: 'fusion',
  ascend: 'ascend',
  glyphSet: 'glyph.set',
  glyph: 'glyph.trigger',
  countered: 'countered',
  attack: 'attack',
  heroAttack: 'swing',
  heal: 'heal',
  armor: 'armor',
  barrier: 'barrier',
  death: 'faint',
  summon: 'summon',
  freeze: 'freeze',
  hush: 'hush',
  bounce: 'bounce',
  transform: 'transform',
  buff: 'buff',
  echo: 'echo',
  mana: 'mana',
  equip: 'equip',
  weaponBreak: 'weapon.break',
  weaponBuff: 'weapon.buff',
};

/** A Reaction sounds like the first element of its pair. */
function reactionElement(db: ContentDB, reactionId: string): Element | undefined {
  const key = Object.entries(db.elements.reactions).find(([, reaction]) => reaction.id === reactionId)?.[0];
  const firstElement = key?.split('+')[0];
  return firstElement && isElement(firstElement) ? firstElement : undefined;
}

function gameOverCue(winner: PlayerId | 'draw', human: PlayerId): CueId {
  if (winner === 'draw') {
    return 'tie';
  }
  return winner === human ? 'win' : 'lose';
}

function detailedCue(db: ContentDB, event: GameEvent, human: PlayerId): Cue | null {
  switch (event.type) {
    case 'turn':
      return { cue: event.player === human ? 'turn.mine' : 'turn.theirs' };
    case 'mulligan':
      return event.count > 0 ? { cue: 'card.shuffle' } : null;
    case 'cast':
      return { cue: 'spell.cast', element: db.cards.get(event.cardId)?.element };
    case 'reaction':
      return { cue: 'reaction', element: reactionElement(db, event.reaction) };
    case 'infuse':
      return { cue: 'infuse', element: event.element };
    case 'power':
      return { cue: 'power', element: db.heroes.get(event.heroId)?.element };
    case 'damage':
      return { cue: event.target.kind === 'hero' ? 'hit.hero' : 'hit' };
    case 'season':
      return { cue: `season.${event.season}` };
    case 'gameOver':
      return { cue: gameOverCue(event.winner, human) };
    default:
      return null;
  }
}

function cueFor(db: ContentDB, event: GameEvent, human: PlayerId): Cue | null {
  const plain = PLAIN_CUES[event.type];
  return plain ? { cue: plain } : detailedCue(db, event, human);
}

/** Extra delay so the sound lands with its animation. */
function delayFor(cue: CueId, impactMs: number, startsTurn: boolean): number {
  switch (cue) {
    case 'hit':
    case 'hit.hero':
      return impactMs;
    case 'faint':
      return impactMs + FAINT_AFTER_HIT_MS;
    case 'card.draw':
      return startsTurn ? DRAW_AFTER_TURN_MS : 0;
    default:
      return 0;
  }
}

/**
 * Pure: the sounds for one action's engine events, in order with small delays: hits after the swing,
 * faints after the hits, and at most a few copies of the same sound.
 */
export function gameCues(db: ContentDB, events: GameEvent[], human: PlayerId): CueCall[] {
  const calls: CueCall[] = [];
  const counts = new Map<CueId, number>();
  const startsTurn = events[0]?.type === 'turn';
  let impactMs = 0;
  for (const event of events) {
    const call = cueFor(db, event, human);
    if (!call) {
      continue;
    }
    const played = counts.get(call.cue) ?? 0;
    if (played >= (PER_ACTION[call.cue] ?? 1)) {
      continue;
    }
    counts.set(call.cue, played + 1);
    if (call.cue === 'attack' || call.cue === 'swing') {
      impactMs = IMPACT_MS;
    }
    calls.push({ ...call, delayMs: played * STAGGER_MS + delayFor(call.cue, impactMs, startsTurn) });
  }
  return calls;
}
