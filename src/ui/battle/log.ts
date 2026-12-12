import type { ContentDB } from '../../content/db';
import { findUnit } from '../../engine';
import type { GameEvent, GameState, PlayerId, TargetRef } from '../../engine/types';
import { tu } from '../../i18n/core';

const name = (db: ContentDB, id: string) => db.cards.get(id)?.name ?? id;

function refName(db: ContentDB, s: GameState, r: TargetRef, human: PlayerId) {
  if (r.kind === 'hero') return r.player === human ? tu('log.yourHero') : tu('log.enemyHero');
  const u = findUnit(s, r.uid)?.unit;
  return u ? name(db, u.cardId) : tu('log.aUnit');
}

/** Human-readable line for the battle log, or null for events not worth a line. */
export function describeEvent(db: ContentDB, s: GameState, e: GameEvent, human: PlayerId): string | null {
  const who = (p: PlayerId) => (p === human ? tu('log.you') : tu('log.opponent'));
  switch (e.t) {
    case 'turn':
      return tu('log.turn', { who: who(e.player), n: Math.ceil(e.turn / 2) });
    case 'play':
      return tu('log.play', { who: who(e.player), card: name(db, e.cardId) });
    case 'cast':
      return tu(e.overcharge ? 'log.castOver' : 'log.cast', { who: who(e.player), card: name(db, e.cardId) });
    case 'fusion':
      return tu('log.fusion', { who: who(e.player), a: name(db, e.a), b: name(db, e.b) });
    case 'reaction': {
      const r = Object.values(db.elements.reactions).find((x) => x.id === e.reaction);
      return tu('log.reaction', { reaction: r?.name ?? e.reaction });
    }
    case 'infuse':
      return tu('log.infuse', { who: who(e.player), card: name(db, e.cardId) });
    case 'ascend':
      return tu('log.ascend');
    case 'glyphSet':
      return tu('log.glyphSet', { who: who(e.player) });
    case 'glyph':
      return tu('log.glyph', { card: name(db, e.cardId) });
    case 'countered':
      return tu('log.countered');
    case 'power':
      return tu('log.power', { who: who(e.player), power: db.heroes.get(e.heroId)?.power.name ?? '' });
    case 'attack':
      return tu('log.attack', {
        attacker: refName(db, s, { kind: 'unit', uid: e.attacker }, human),
        target: refName(db, s, e.target, human),
      });
    case 'death':
      return tu('log.death', { card: name(db, e.cardId) });
    case 'burn':
      return tu('log.burn', { who: who(e.player) });
    case 'fatigue':
      return tu('log.fatigue', { who: who(e.player), n: e.amount });
    case 'bounce':
      return tu('log.bounce', { card: name(db, e.cardId) });
    case 'transform':
      return tu('log.transform', { card: name(db, e.cardId) });
    case 'gameOver':
      return e.winner === 'draw' ? tu('log.draw') : tu('log.winner', { who: who(e.winner) });
    default:
      return null;
  }
}
