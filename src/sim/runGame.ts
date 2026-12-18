import { type AIConfig, aiMulligan, chooseAction } from '../ai';
import { END } from '../ai/end';
import type { ContentDB } from '../content/db';
import { applyAction, newGame, viewFor } from '../engine';
import { type GameConfig, type GameState, PLAYER_IDS } from '../engine/types';

export interface GameResult {
  state: GameState;
  actions: number;
  illegal: number;
  turns: number;
}

/** An AI that keeps acting past this many actions in one turn is stuck: its turn is ended. */
const MAX_ACTIONS_PER_TURN = 60;
/** A whole game never needs this many actions; stop a runaway one. */
const MAX_ACTIONS_PER_GAME = 5000;

/** Play a full AI-vs-AI game. */
export function runGame(db: ContentDB, config: GameConfig, ais: [AIConfig, AIConfig]): GameResult {
  let state = newGame(db, config);
  for (const pid of PLAYER_IDS) {
    state = applyAction(db, state, aiMulligan(db, viewFor(state, pid), pid)).state;
  }
  let actions = 0;
  let illegal = 0;
  let turnActions = 0;
  let turn = state.turn;
  while (state.phase === 'main' && actions < MAX_ACTIONS_PER_GAME) {
    const pid = state.active;
    if (state.turn !== turn) {
      turn = state.turn;
      turnActions = 0;
    }
    turnActions++;
    const action = turnActions > MAX_ACTIONS_PER_TURN ? END : chooseAction(db, viewFor(state, pid), ais[pid]);
    const result = applyAction(db, state, action);
    if (result.error) {
      illegal++;
      state = applyAction(db, state, END).state;
    } else {
      state = result.state;
    }
    actions++;
  }
  return { state, actions, illegal, turns: state.turn };
}
