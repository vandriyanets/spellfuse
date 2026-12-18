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
import { isOver } from './queries/refs';
import { endTurn } from './turn';
import { type Action, type ApplyResult, type GameState, other } from './types';

type MainAction = Exclude<Action, { type: 'mulligan' } | { type: 'concede' }>;
type Handlers = { [Type in MainAction['type']]: (ctx: Ctx, action: Extract<Action, { type: Type }>) => void };

const HANDLERS: Handlers = {
  playUnit: doPlayUnit,
  castSpell: doCastSpell,
  fuse: doFuse,
  infuse: doInfuse,
  setGlyph: doSetGlyph,
  heroPower: doHeroPower,
  attack: doAttack,
  equip: doEquip,
  heroAttack: doHeroAttack,
  endTurn: (ctx) => endTurn(ctx),
};

function dispatch(ctx: Ctx, action: MainAction): void {
  // TypeScript can't correlate a table entry with the action's own type, so the handler is widened here once.
  const handler = HANDLERS[action.type] as (ctx: Ctx, action: MainAction) => void;
  handler(ctx, action);
}

function resolve(ctx: Ctx, action: Action): void {
  const { state } = ctx;
  if (isOver(state)) {
    fail('gameOver');
  }
  if (action.type === 'concede') {
    state.phase = 'over';
    state.winner = other(action.player);
    ctx.events.push({ type: 'gameOver', winner: state.winner });
    return;
  }
  if (state.phase === 'mulligan') {
    if (action.type !== 'mulligan') {
      fail('mulliganFirst');
    }
    doMulligan(ctx, action);
    return;
  }
  if (action.type === 'mulligan') {
    fail('mulliganOver');
  }
  dispatch(ctx, action);
}

/** Applies an action to a copy of `state`. An illegal action returns the unchanged state and an error. */
export function applyAction(db: ContentDB, state: GameState, action: Action): ApplyResult {
  const ctx: Ctx = { db, state: cloneState(state), events: [], depth: 0 };
  try {
    resolve(ctx, action);
    return { state: ctx.state, events: ctx.events };
  } catch (error) {
    if (error instanceof RuleError) {
      return { state, events: [], error: error.info };
    }
    throw error;
  }
}
