import type { ContentDB } from '../content/db';
import type { Element } from '../content/schema';
import type { GameEvent, PlayerId } from '../engine/types';
import type { CueId } from './cues';

export interface CueCall {
  cue: CueId;
  delayMs: number;
  element?: Element;
}

/** After a swing, hits land a beat later, as the lunge connects. */
const IMPACT_MS = 140;
/** Most copies of one sound per action (an area spell hits many units at once). */
const PER_ACTION: Partial<Record<CueId, number>> = { hit: 3, 'card.draw': 2, faint: 2, summon: 2 };
const STAGGER_MS = 60;

function reactionElement(db: ContentDB, id: string): Element | undefined {
  const key = Object.entries(db.elements.reactions).find(([, r]) => r.id === id)?.[0];
  return key?.split('+')[0] as Element | undefined;
}

function cueFor(db: ContentDB, e: GameEvent, human: PlayerId): Omit<CueCall, 'delayMs'> | null {
  const card = (id: string) => db.cards.get(id)?.element;
  switch (e.t) {
    case 'turn':
      return { cue: e.player === human ? 'turn.mine' : 'turn.theirs' };
    case 'draw':
      return { cue: 'card.draw' };
    case 'burn':
      return { cue: 'card.burn' };
    case 'fatigue':
      return { cue: 'fatigue' };
    case 'mulligan':
      return e.count > 0 ? { cue: 'card.shuffle' } : null;
    case 'play':
      return { cue: 'card.play' };
    case 'cast':
      return { cue: 'spell.cast', element: card(e.cardId) };
    case 'fusion':
      return { cue: 'fusion' };
    case 'reaction':
      return { cue: 'reaction', element: reactionElement(db, e.reaction) };
    case 'infuse':
      return { cue: 'infuse', element: e.element };
    case 'ascend':
      return { cue: 'ascend' };
    case 'glyphSet':
      return { cue: 'glyph.set' };
    case 'glyph':
      return { cue: 'glyph.trigger' };
    case 'countered':
      return { cue: 'countered' };
    case 'power':
      return { cue: 'power', element: db.heroes.get(e.heroId)?.element };
    case 'attack':
      return { cue: 'attack' };
    case 'heroAttack':
      return { cue: 'swing' };
    case 'damage':
      return { cue: e.target.kind === 'hero' ? 'hit.hero' : 'hit' };
    case 'heal':
      return { cue: 'heal' };
    case 'armor':
      return { cue: 'armor' };
    case 'barrier':
      return { cue: 'barrier' };
    case 'death':
      return { cue: 'faint' };
    case 'summon':
      return { cue: 'summon' };
    case 'freeze':
      return { cue: 'freeze' };
    case 'hush':
      return { cue: 'hush' };
    case 'bounce':
      return { cue: 'bounce' };
    case 'transform':
      return { cue: 'transform' };
    case 'buff':
      return { cue: 'buff' };
    case 'echo':
      return { cue: 'echo' };
    case 'mana':
      return { cue: 'mana' };
    case 'equip':
      return { cue: 'equip' };
    case 'weaponBreak':
      return { cue: 'weapon.break' };
    case 'weaponBuff':
      return { cue: 'weapon.buff' };
    case 'season':
      return { cue: `season.${e.season}` };
    case 'gameOver':
      return { cue: e.winner === 'draw' ? 'tie' : e.winner === human ? 'win' : 'lose' };
    default:
      return null;
  }
}

/**
 * Pure: the sounds for one action's engine events, in order with small delays: hits after the swing,
 * faints after the hits, and at most a few copies of the same sound.
 */
export function gameCues(db: ContentDB, events: GameEvent[], human: PlayerId): CueCall[] {
  const out: CueCall[] = [];
  const counts = new Map<CueId, number>();
  let impact = 0;
  for (const e of events) {
    const c = cueFor(db, e, human);
    if (!c) continue;
    const n = counts.get(c.cue) ?? 0;
    if (n >= (PER_ACTION[c.cue] ?? 1)) continue;
    counts.set(c.cue, n + 1);
    if (c.cue === 'attack' || c.cue === 'swing') impact = IMPACT_MS;
    let delayMs = n * STAGGER_MS;
    if (c.cue === 'hit' || c.cue === 'hit.hero') delayMs += impact;
    if (c.cue === 'faint') delayMs += impact + 200;
    if (c.cue === 'card.draw' && events[0]?.t === 'turn') delayMs += 350;
    out.push({ ...c, delayMs });
  }
  return out;
}
