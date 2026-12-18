import { signed } from '../../../content/textParts';
import type { GameEvent, TargetRef } from '../../../engine/types';
import { tRules } from '../../../i18n/core';
import { cardEffect } from './cardEffects';
import { type HistoryCtx, reactionName, refLabel, refSide } from './context';
import { type EffectLine, fx } from './fx';

const unitRef = (uid: number): TargetRef => ({ kind: 'unit', uid });

/** Something happening to a unit: named after the unit, on its owner's side. */
const toUnit = (ctx: HistoryCtx, uid: number) => ({
  target: refLabel(ctx, unitRef(uid)),
  side: refSide(ctx, unitRef(uid)),
});

function buffEffect(ctx: HistoryCtx, event: Extract<GameEvent, { type: 'buff' }>): EffectLine {
  const { target, side } = toUnit(ctx, event.unit);
  if (!event.attack && !event.health) {
    return fx('buff', { target }, { side }, 'statsSet');
  }
  return fx('buff', { target, attack: signed(event.attack), health: signed(event.health) }, { side });
}

/** Damage, healing, armor and what happens to units on the board. */
function boardEffect(ctx: HistoryCtx, event: GameEvent): EffectLine | null {
  switch (event.type) {
    case 'damage':
    case 'heal': {
      const vars = { target: refLabel(ctx, event.target), value: event.amount };
      return fx(event.type, vars, { amount: event.amount, side: refSide(ctx, event.target) });
    }
    case 'armor': {
      const target = refLabel(ctx, { kind: 'hero', player: event.player });
      return fx('armor', { target, value: event.amount }, { side: event.player });
    }
    case 'barrier':
    case 'freeze':
    case 'hush': {
      const { target, side } = toUnit(ctx, event.unit);
      return fx(event.type, { target }, { side });
    }
    case 'buff':
      return buffEffect(ctx, event);
    case 'reaction':
      return fx('reaction', { reaction: reactionName(ctx.db, event.reaction) }, { side: event.player });
    case 'ascend':
      return fx('ascend', { target: refLabel(ctx, unitRef(event.unit)) }, { side: event.player });
    case 'season':
      return fx('season', { season: tRules(`season.${event.season}`) }, { side: event.player });
    case 'gameOver':
      if (event.winner === 'draw') {
        return fx('gameOver', {}, {}, 'gameDraw');
      }
      return fx('gameOver', {}, { side: event.winner }, event.winner === ctx.human ? 'won' : 'lost');
    default:
      return null;
  }
}

/** One engine event as a history effect, or null when it is not worth showing. */
export function effectFor(ctx: HistoryCtx, event: GameEvent): EffectLine | null {
  return boardEffect(ctx, event) ?? cardEffect(ctx, event);
}
