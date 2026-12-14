import { aiMulligan } from '../../ai';
import { applyAction, newGame, viewFor } from '../../engine';
import type { Action, GameState } from '../../engine/types';
import { pickBoard } from '../battle/board/pickBoard';
import { runAITurn } from './aiRunner';
import { AI, db, HUMAN } from './constants';
import type { Battle, BattleConfig, Slice } from './types';

export interface BattleSlice {
  battle: Battle | null;
  startBattle: (cfg: BattleConfig) => void;
  mulligan: (replace: number[]) => void;
  /** A human action; returns false (and shows a toast) when it is illegal. */
  dispatch: (a: Action) => boolean;
  concede: () => void;
  leaveBattle: () => void;
  /** Apply any action to the current battle; returns the rule error, if any. */
  applyGameAction: (a: Action) => string | undefined;
}

let battleSeq = 0;
/** The last battlefield, so the next battle gets a different one even after leaving. */
let lastBoard: string | undefined;

export const createBattleSlice: Slice<BattleSlice> = (set, get, api) => {
  function finish(game: GameState) {
    const b = get().battle;
    if (!b || b.result) return;
    const result = game.winner === HUMAN ? 'win' : game.winner === 'draw' ? 'draw' : 'loss';
    set({ battle: { ...b, result }, draft: null, selected: null });
    if (b.config.mode === 'arena') get().arenaRecordResult(b.config.opponent, result === 'win');
  }

  function afterHumanAction() {
    const b = get().battle;
    if (b && b.game.phase === 'main' && b.game.active === AI) void runAITurn(api);
  }

  return {
    battle: null,

    applyGameAction: (action) => {
      const b = get().battle;
      if (!b) return 'No battle';
      const r = applyAction(db, b.game, action);
      if (r.error) return r.error;
      set({ battle: { ...b, game: r.state } });
      get().present(r.events, b.game);
      if (r.state.phase === 'over') finish(r.state);
      return undefined;
    },

    startBattle: (config) => {
      const seed = (Date.now() ^ (Math.random() * 0xffffffff)) >>> 0;
      let game = newGame(db, {
        seed,
        players: [
          { heroId: config.player.heroId, secondary: config.player.secondary, deck: config.player.cards },
          {
            heroId: config.opponent.heroId,
            secondary: config.opponent.secondary,
            deck: config.opponent.cards,
          },
        ],
      });
      game = applyAction(db, game, aiMulligan(db, viewFor(game, AI), AI)).state;
      get().clearStage();
      const board = pickBoard(db.boards, lastBoard);
      lastBoard = board;
      set({
        screen: 'battle',
        battle: {
          id: ++battleSeq,
          config,
          game,
          history: [],
          aiThinking: false,
          board,
        },
        draft: null,
        selected: null,
        floaters: [],
        banner: null,
      });
    },

    mulligan: (replace) => {
      const err = get().applyGameAction({ type: 'mulligan', player: HUMAN, replace });
      if (err) get().showToast(err);
      else afterHumanAction();
    },

    dispatch: (action) => {
      const b = get().battle;
      if (!b || b.game.active !== HUMAN || b.aiThinking) return false;
      const err = get().applyGameAction(action);
      if (err) {
        get().showToast(err);
        return false;
      }
      set({ draft: null, selected: null });
      afterHumanAction();
      return true;
    },

    concede: () => {
      get().applyGameAction({ type: 'concede', player: HUMAN });
    },

    leaveBattle: () => {
      const b = get().battle;
      get().clearStage();
      set({
        battle: null,
        draft: null,
        selected: null,
        screen: b?.config.mode === 'arena' ? 'arena' : 'menu',
      });
    },
  };
};
