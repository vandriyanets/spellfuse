import type { ContentDB } from '../content/db';
import { doAttack } from './actions/attack';
import { doCastSpell } from './actions/castSpell';
import { doEquip } from './actions/equip';
import { doFuse } from './actions/fuse';
import { doHeroAttack } from './actions/heroAttack';
import { doHeroPower } from './actions/heroPower';
import { doInfuse } from './actions/infuse';
import { doMulligan } from './actions/mulligan';
import { doPlayUnit } from './actions/playUnit';
import { doSetGlyph } from './actions/setGlyph';
import { cloneState } from './clone';
import { type Ctx, fail, RuleError } from './context';
import { endTurn } from './turn';
import { type Action, type ApplyResult, type GameState, other } from './types';

export function applyAction(db: ContentDB, state: GameState, action: Action): ApplyResult {
  const s = cloneState(state);
  const ctx: Ctx = { db, s, ev: [], depth: 0 };
  try {
    if (s.phase === 'over') fail('The game is over');
    if (action.type === 'concede') {
      s.phase = 'over';
      s.winner = other(action.player);
      ctx.ev.push({ t: 'gameOver', winner: s.winner });
      return { state: s, events: ctx.ev };
    }
    if (s.phase === 'mulligan') {
      if (action.type !== 'mulligan') fail('Choose your mulligan first');
      doMulligan(ctx, action as Extract<Action, { type: 'mulligan' }>);
      return { state: s, events: ctx.ev };
    }
    switch (action.type) {
      case 'mulligan':
        fail('The mulligan is over');
        break;
      case 'playUnit':
        doPlayUnit(ctx, action);
        break;
      case 'castSpell':
        doCastSpell(ctx, action);
        break;
      case 'fuse':
        doFuse(ctx, action);
        break;
      case 'infuse':
        doInfuse(ctx, action);
        break;
      case 'setGlyph':
        doSetGlyph(ctx, action);
        break;
      case 'heroPower':
        doHeroPower(ctx, action);
        break;
      case 'attack':
        doAttack(ctx, action);
        break;
      case 'equip':
        doEquip(ctx, action);
        break;
      case 'heroAttack':
        doHeroAttack(ctx, action);
        break;
      case 'endTurn':
        endTurn(ctx);
        break;
    }
    return { state: s, events: ctx.ev };
  } catch (e) {
    if (e instanceof RuleError) return { state, events: [], error: e.message };
    throw e;
  }
}
