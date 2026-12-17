import type { GameEvent } from '../../../engine/types';
import { tr, tu } from '../../../i18n/core';
import type { EffectKind, HistoryEffect } from '../types';
import { cardName, type HistoryCtx, reactionName, refLabel, refSide } from './context';

type Fx = Omit<HistoryEffect, 'id'>;

const fx = (kind: EffectKind, vars: Record<string, unknown>, extra?: Partial<Fx>, key: string = kind): Fx => {
  const text = tu(`history.fx.${key}`, vars);
  return { kind, text: text.charAt(0).toUpperCase() + text.slice(1), ...extra };
};

const signed = (n: number) => (n < 0 ? `${n}` : `+${n}`);

/** One engine event as a history effect, or null when it is not worth showing. */
export function effectFor(c: HistoryCtx, e: GameEvent): Fx | null {
  const unit = (uid: number) => ({ kind: 'unit', uid }) as const;
  const mine = 'player' in e && e.player === c.human;
  switch (e.t) {
    case 'damage':
      return fx(
        'damage',
        { target: refLabel(c, e.target), n: e.amount },
        { amount: e.amount, side: refSide(c, e.target) },
      );
    case 'heal':
      return fx(
        'heal',
        { target: refLabel(c, e.target), n: e.amount },
        { amount: e.amount, side: refSide(c, e.target) },
      );
    case 'armor':
      return fx(
        'armor',
        { target: refLabel(c, { kind: 'hero', player: e.player }), n: e.amount },
        { side: e.player },
      );
    case 'barrier':
      return fx('barrier', { target: refLabel(c, unit(e.unit)) }, { side: refSide(c, unit(e.unit)) });
    case 'freeze':
    case 'hush':
      return fx(e.t, { target: refLabel(c, unit(e.unit)) }, { side: refSide(c, unit(e.unit)) });
    case 'death':
    case 'summon':
    case 'bounce':
      return fx(e.t, { card: cardName(c, e.cardId) }, { cardId: e.cardId, side: e.player, amount: 1 });
    case 'transform':
      return fx(
        'transform',
        { card: cardName(c, e.cardId) },
        { cardId: e.cardId, side: refSide(c, unit(e.unit)) },
      );
    case 'buff': {
      const target = refLabel(c, unit(e.unit));
      const side = refSide(c, unit(e.unit));
      if (!e.attack && !e.health) return fx('buff', { target }, { side }, 'statsSet');
      return fx('buff', { target, a: signed(e.attack), h: signed(e.health) }, { side });
    }
    case 'echo':
      return fx(
        'echo',
        { card: cardName(c, e.cardId) },
        { cardId: e.cardId, side: e.player },
        mine ? 'echo' : 'echoTheirs',
      );
    case 'mana':
      return fx('mana', { n: e.amount }, { side: e.player }, mine ? 'mana' : 'manaTheirs');
    case 'draw':
      // The opponent's draws stay hidden.
      return mine
        ? fx('draw', { card: cardName(c, e.cardId) }, { cardId: e.cardId, side: e.player })
        : fx('draw', {}, { side: e.player }, 'drawHidden');
    case 'burn':
      return mine
        ? fx('burn', { card: cardName(c, e.cardId) }, { cardId: e.cardId, side: e.player })
        : fx('burn', {}, { side: e.player }, 'burnHidden');
    case 'fatigue':
      return fx(
        'fatigue',
        { n: e.amount },
        { amount: e.amount, side: e.player },
        mine ? 'fatigue' : 'fatigueTheirs',
      );
    case 'reaction':
      return fx('reaction', { reaction: reactionName(c.db, e.reaction) }, { side: e.player });
    case 'ascend':
      return fx('ascend', { target: refLabel(c, unit(e.unit)) }, { side: e.player });
    case 'glyph':
      return fx('glyph', { card: cardName(c, e.cardId) }, { cardId: e.cardId, side: e.player });
    case 'countered':
      return fx('countered', { card: cardName(c, e.cardId) }, { cardId: e.cardId, side: e.player });
    case 'equip':
      return fx('weapon', { card: cardName(c, e.cardId) }, { cardId: e.cardId, side: e.player }, 'equip');
    case 'weaponBreak':
      return fx(
        'weapon',
        { card: cardName(c, e.cardId) },
        { cardId: e.cardId, side: e.player },
        'weaponBreak',
      );
    case 'weaponBuff':
      return fx('weapon', { a: signed(e.attack), d: signed(e.durability) }, { side: e.player }, 'weaponBuff');
    case 'season':
      return fx('season', { season: tr(`season.${e.season}`) }, { side: e.player });
    case 'gameOver':
      if (e.winner === 'draw') return fx('gameOver', {}, {}, 'gameDraw');
      return fx('gameOver', {}, { side: e.winner }, e.winner === c.human ? 'won' : 'lost');
    default:
      return null;
  }
}
