import { type AIConfig, aiMulligan, chooseAction } from '../ai/ai';
import type { ContentDB } from '../content/db';
import { applyAction, newGame, viewFor } from '../engine/engine';
import type { GameConfig, GameState, PlayerId } from '../engine/types';

export interface GameResult {
  state: GameState;
  actions: number;
  illegal: number;
  turns: number;
}

const MAX_ACTIONS_PER_TURN = 60;

/** Play a full AI-vs-AI game. */
export function runGame(db: ContentDB, cfg: GameConfig, ais: [AIConfig, AIConfig]): GameResult {
  let s = newGame(db, cfg);
  for (const pid of [0, 1] as PlayerId[]) {
    s = applyAction(db, s, aiMulligan(db, viewFor(s, pid), pid)).state;
  }
  let actions = 0;
  let illegal = 0;
  let turnActions = 0;
  let turn = s.turn;
  while (s.phase === 'main' && actions < 5000) {
    const pid = s.active;
    if (s.turn !== turn) {
      turn = s.turn;
      turnActions = 0;
    }
    let action = chooseAction(db, viewFor(s, pid), ais[pid]);
    if (++turnActions > MAX_ACTIONS_PER_TURN) action = { type: 'endTurn' };
    const r = applyAction(db, s, action);
    if (r.error) {
      illegal++;
      s = applyAction(db, s, { type: 'endTurn' }).state;
    } else {
      s = r.state;
    }
    actions++;
  }
  return { state: s, actions, illegal, turns: s.turn };
}
