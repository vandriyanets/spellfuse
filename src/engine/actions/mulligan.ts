import { type Ctx, fail } from '../context';
import { addCardToHand } from '../primitives';
import { shuffle } from '../rng';
import { startTurn } from '../turn';
import { type Action, other } from '../types';

export function doMulligan(ctx: Ctx, action: Extract<Action, { type: 'mulligan' }>): void {
  const { state } = ctx;
  const player = state.players[action.player];
  if (player.mulliganed) {
    fail('alreadyMulliganed');
  }
  const replace = new Set(action.replace);
  const returned = player.hand.filter((card) => replace.has(card.uid));
  player.hand = player.hand.filter((card) => !replace.has(card.uid));
  for (const _card of returned) {
    const drawn = player.deck.shift();
    if (drawn) {
      player.hand.push(drawn);
    }
  }
  player.deck.push(...returned);
  shuffle(state, player.deck);
  player.mulliganed = true;
  ctx.events.push({ type: 'mulligan', player: action.player, count: returned.length });
  if (state.players.every((each) => each.mulliganed)) {
    state.phase = 'main';
    addCardToHand(ctx, other(state.firstPlayer), ctx.db.rules.secondPlayerBonusCard);
    startTurn(ctx, state.firstPlayer);
  }
}
