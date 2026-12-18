import type { Keyword } from '../../content/schema';
import {
  type CardInst,
  type GameState,
  other,
  type PlayerId,
  type PlayerState,
  type TargetRef,
  type Unit,
} from '../types';

export const heroRef = (player: PlayerId): TargetRef => ({ kind: 'hero', player });

export const unitRef = (unit: Unit): TargetRef => ({ kind: 'unit', uid: unit.uid });

export function sameRef(left: TargetRef, right: TargetRef): boolean {
  if (left.kind === 'hero') {
    return right.kind === 'hero' && left.player === right.player;
  }
  return right.kind === 'unit' && left.uid === right.uid;
}

export const has = (unit: Unit, keyword: Keyword): boolean => unit.keywords.includes(keyword);

/** A unit's current Attack: its printed Attack plus temporary modifiers, never below 0. */
export const attackOf = (unit: Unit): number =>
  Math.max(0, unit.attack + unit.mods.reduce((total, mod) => total + mod.attack, 0));

export const alive = (unit: Unit): boolean => unit.health > 0;

/** Function form avoids TypeScript narrowing `phase` across calls that may end the game. */
export const isOver = (state: GameState): boolean => state.phase === 'over';

/** Does `pid`'s opponent have a frozen unit (the Silk condition "if an enemy unit is frozen")? */
export const enemyHasFrozen = (state: GameState, pid: PlayerId): boolean =>
  state.players[other(pid)].board.some((unit) => alive(unit) && unit.frozen);

export interface FoundUnit {
  unit: Unit;
  player: PlayerId;
  index: number;
}

export function findUnit(state: GameState, uid: number | undefined): FoundUnit | null {
  if (uid === undefined) {
    return null;
  }
  for (const player of state.players) {
    const index = player.board.findIndex((boardUnit) => boardUnit.uid === uid);
    const unit = player.board[index];
    if (unit) {
      return { unit, player: player.id, index };
    }
  }
  return null;
}

export function attunementOf(state: GameState, pid: PlayerId): number {
  return state.players[pid].board.reduce((total, unit) => total + (alive(unit) ? unit.attunement : 0), 0);
}

/** A card in a player's hand by uid (none for a missing or unknown uid). */
export function handCardOf(player: PlayerState, uid: number | null | undefined): CardInst | undefined {
  return uid === null || uid === undefined ? undefined : player.hand.find((card) => card.uid === uid);
}
