import type { Rules } from '../../content/schema';

/** Each player takes one turn per round, so the shared turn counter advances twice per round. */
export const TURNS_PER_ROUND = 2;

/** Turns each player has had so far (fractional while the round is half done). */
export const turnsPerPlayer = (turn: number): number => turn / TURNS_PER_ROUND;

/** The 1-based round a turn belongs to. */
export const roundOf = (turn: number): number => Math.ceil(turn / TURNS_PER_ROUND);

/** The shared turn counter at which a game is called a draw (`rules.turnCap` is counted in rounds). */
export const lastTurn = (rules: Rules): number => rules.turnCap * TURNS_PER_ROUND;
