import type { Season } from '../../content/schema';
import type { GameState, PlayerId, SeasonState, TargetRef } from '../types';
import { act, give, setMana, startGame } from './testkit';

/** The Wheel of the Year: Hazel's seasons, Turn the Page, season triggers and Perennial. */
export const hazel = (): GameState => {
  const state = startGame({ hero0: 'test-hero-seasons' });
  setMana(state, 0, 10);
  return state;
};
export const wheelOf = (state: GameState, pid: PlayerId): SeasonState => {
  const season = state.players[pid].season;
  if (!season) {
    throw new Error(`Player ${pid} keeps no Wheel of the Year`);
  }
  return season;
};
export const wheel = (state: GameState): SeasonState => wheelOf(state, 0);
export const setWheel = (state: GameState, current: Season, turnsLeft = 2): void => {
  wheel(state).current = current;
  wheel(state).turnsLeft = turnsLeft;
};
export const cast = (state: GameState, cardId: string, target?: TargetRef): GameState =>
  act(state, { type: 'castSpell', uid: give(state, 0, cardId).uid, target });
export const play = (state: GameState, cardId: string, pid: PlayerId = 0): GameState =>
  act(state, { type: 'playUnit', uid: give(state, pid, cardId).uid });
export const inHand = (state: GameState, cardId: string): boolean =>
  state.players[0].hand.some((card) => card.cardId === cardId);
