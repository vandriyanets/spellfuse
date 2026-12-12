import { getDB } from '../../content/db';
import type { PlayerId } from '../../engine/types';

/** The content database used by the UI. */
export const db = getDB();
/** Seats: the human always plays seat 0 against the AI in seat 1. */
export const HUMAN: PlayerId = 0;
export const AI: PlayerId = 1;
