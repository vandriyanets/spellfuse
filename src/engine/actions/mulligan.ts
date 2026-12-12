import { type Ctx, fail } from '../context';
import { addCardToHand } from '../primitives';
import { shuffle } from '../rng';
import { startTurn } from '../turn';
import { type Action, other } from '../types';

export function doMulligan(ctx: Ctx, act: Extract<Action, { type: 'mulligan' }>) {
  const s = ctx.s;
  const p = s.players[act.player];
  if (p.mulliganed) fail('Already mulliganed');
  const replace = new Set(act.replace);
  const back = p.hand.filter((c) => replace.has(c.uid));
  p.hand = p.hand.filter((c) => !replace.has(c.uid));
  for (let i = 0; i < back.length; i++) {
    const c = p.deck.shift();
    if (c) p.hand.push(c);
  }
  p.deck.push(...back);
  shuffle(s, p.deck);
  p.mulliganed = true;
  ctx.ev.push({ t: 'mulligan', player: act.player, count: back.length });
  if (s.players[0].mulliganed && s.players[1].mulliganed) {
    s.phase = 'main';
    addCardToHand(ctx, other(s.firstPlayer), ctx.db.rules.secondPlayerBonusCard);
    startTurn(ctx, s.firstPlayer);
  }
}
