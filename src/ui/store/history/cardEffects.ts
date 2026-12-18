import { signed } from '../../../content/textParts';
import type { GameEvent } from '../../../engine/types';
import { cardName, type HistoryCtx, refSide } from './context';
import { type EffectLine, fx } from './fx';

/** An event about one card, named after it. */
const aboutCard = (ctx: HistoryCtx, cardId: string) => ({ card: cardName(ctx, cardId) });

function hiddenOrShown(
  ctx: HistoryCtx,
  event: Extract<GameEvent, { type: 'draw' | 'burn' }>,
  mine: boolean,
): EffectLine {
  // The opponent's draws and burnt cards stay hidden.
  return mine
    ? fx(event.type, aboutCard(ctx, event.cardId), { cardId: event.cardId, side: event.player })
    : fx(event.type, {}, { side: event.player }, `${event.type}Hidden`);
}

/** Cards entering, leaving or changing: draws, summons, deaths, glyphs, weapons, mana. */
export function cardEffect(ctx: HistoryCtx, event: GameEvent): EffectLine | null {
  const mine = 'player' in event && event.player === ctx.human;
  switch (event.type) {
    case 'death':
    case 'summon':
    case 'bounce':
      return fx(event.type, aboutCard(ctx, event.cardId), {
        cardId: event.cardId,
        side: event.player,
        amount: 1,
      });
    case 'transform': {
      const side = refSide(ctx, { kind: 'unit', uid: event.unit });
      return fx('transform', aboutCard(ctx, event.cardId), { cardId: event.cardId, side });
    }
    case 'echo': {
      const extra = { cardId: event.cardId, side: event.player };
      return fx('echo', aboutCard(ctx, event.cardId), extra, mine ? 'echo' : 'echoTheirs');
    }
    case 'mana':
      return fx('mana', { value: event.amount }, { side: event.player }, mine ? 'mana' : 'manaTheirs');
    case 'draw':
    case 'burn':
      return hiddenOrShown(ctx, event, mine);
    case 'fatigue': {
      const extra = { amount: event.amount, side: event.player };
      return fx('fatigue', { value: event.amount }, extra, mine ? 'fatigue' : 'fatigueTheirs');
    }
    case 'glyph':
    case 'countered':
      return fx(event.type, aboutCard(ctx, event.cardId), { cardId: event.cardId, side: event.player });
    case 'equip':
    case 'weaponBreak':
      return fx(
        'weapon',
        aboutCard(ctx, event.cardId),
        { cardId: event.cardId, side: event.player },
        event.type,
      );
    case 'weaponBuff': {
      const vars = { attack: signed(event.attack), durability: signed(event.durability) };
      return fx('weapon', vars, { side: event.player }, 'weaponBuff');
    }
    default:
      return null;
  }
}
