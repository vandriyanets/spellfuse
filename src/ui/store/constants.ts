import { getDB } from '../../content/db';
import type { PlayerId } from '../../engine/types';

/** The content database used by the UI. */
export const db = getDB();
/** Seats: the human always plays seat 0 against the AI in seat 1. */
export const HUMAN: PlayerId = 0;
export const AI: PlayerId = 1;

/** A fresh random seed for a new game or arena run: the clock mixed with a random 32-bit number. */
const UINT32_MAX = 0xffffffff;
export const freshSeed = (): number => (Date.now() ^ (Math.random() * UINT32_MAX)) >>> 0;

/** The `data-side` value for a player's things: "me" for the human, "foe" for the AI, none if unknown. */
export const sideOf = (player: PlayerId | undefined): 'me' | 'foe' | undefined => {
  if (player === undefined) {
    return undefined;
  }
  return player === HUMAN ? 'me' : 'foe';
};
