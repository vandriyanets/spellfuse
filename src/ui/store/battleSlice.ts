import type { StoreApi } from 'zustand';
import { aiMulligan } from '../../ai';
import { applyAction, newGame, playerConfigOf, viewFor } from '../../engine';
import type { Action, GameState } from '../../engine/types';
import { tUi } from '../../i18n/core';
import { pickBoard } from '../battle/board/pickBoard';
import { runAITurn } from './aiRunner';
import { AI, db, freshSeed, HUMAN } from './constants';
import { ruleErrorText } from './ruleErrorText';
import type { Battle, BattleConfig, DeckChoice, Slice, State } from './types';

type BattleResult = NonNullable<Battle['result']>;

export interface BattleSlice {
  battle: Battle | null;
  startBattle: (config: BattleConfig) => void;
  mulligan: (replace: number[]) => void;
  /** A human action; returns false (and shows a toast) when it is illegal. */
  dispatch: (action: Action) => boolean;
  concede: () => void;
  leaveBattle: () => void;
  /** Apply any action to the current battle; returns the (translated) rule error, if any. */
  applyGameAction: (action: Action) => string | undefined;
}

type Store = Pick<StoreApi<State>, 'getState' | 'setState'>;

let battleSeq = 0;
/** The last battlefield, so the next battle gets a different one even after leaving. */
let lastBoard: string | undefined;

function resultOf(game: GameState): BattleResult {
  if (game.winner === HUMAN) {
    return 'win';
  }
  return game.winner === 'draw' ? 'draw' : 'loss';
}

function finish({ getState, setState }: Store, game: GameState): void {
  const battle = getState().battle;
  if (!battle || battle.result) {
    return;
  }
  const result = resultOf(game);
  setState({ battle: { ...battle, result }, draft: null, selected: null });
  if (battle.config.mode === 'arena') {
    getState().arenaRecordResult(battle.config.opponent, result === 'win');
  }
}

function afterHumanAction(store: Store): void {
  const battle = store.getState().battle;
  if (battle && battle.game.phase === 'main' && battle.game.active === AI) {
    void runAITurn(store);
  }
}

function applyGameAction(store: Store, action: Action): string | undefined {
  const battle = store.getState().battle;
  if (!battle) {
    return tUi('ruleError.noBattle');
  }
  const result = applyAction(db, battle.game, action);
  if (result.error) {
    return ruleErrorText(result.error);
  }
  store.setState({ battle: { ...battle, game: result.state } });
  store.getState().present(result.events, battle.game);
  if (result.state.phase === 'over') {
    finish(store, result.state);
  }
  return undefined;
}

const deckEntry = (choice: DeckChoice) => ({
  hero: choice.heroId,
  secondary: choice.secondary,
  cards: choice.cards,
});

function startBattle({ getState, setState }: Store, config: BattleConfig): void {
  const seed = freshSeed();
  let game = newGame(db, {
    seed,
    players: [playerConfigOf(deckEntry(config.player)), playerConfigOf(deckEntry(config.opponent))],
  });
  game = applyAction(db, game, aiMulligan(db, viewFor(game, AI), AI)).state;
  getState().clearStage();
  const board = pickBoard(db.boards, lastBoard);
  lastBoard = board;
  battleSeq++;
  setState({
    screen: 'battle',
    battle: { id: battleSeq, config, game, history: [], aiThinking: false, board },
    draft: null,
    selected: null,
    floaters: [],
    banner: null,
  });
}

function dispatch(store: Store, action: Action): boolean {
  const battle = store.getState().battle;
  if (!battle || battle.game.active !== HUMAN || battle.aiThinking) {
    return false;
  }
  const error = applyGameAction(store, action);
  if (error) {
    store.getState().showToast(error);
    return false;
  }
  store.setState({ draft: null, selected: null });
  afterHumanAction(store);
  return true;
}

export const createBattleSlice: Slice<BattleSlice> = (set, get) => {
  const store: Store = { getState: get, setState: set };
  return {
    battle: null,
    applyGameAction: (action) => applyGameAction(store, action),
    startBattle: (config) => startBattle(store, config),
    mulligan: (replace) => {
      const error = applyGameAction(store, { type: 'mulligan', player: HUMAN, replace });
      if (error) {
        get().showToast(error);
      } else {
        afterHumanAction(store);
      }
    },
    dispatch: (action) => dispatch(store, action),
    concede: () => {
      applyGameAction(store, { type: 'concede', player: HUMAN });
    },
    leaveBattle: () => {
      const battle = get().battle;
      get().clearStage();
      set({
        battle: null,
        draft: null,
        selected: null,
        screen: battle?.config.mode === 'arena' ? 'arena' : 'menu',
      });
    },
  };
};
