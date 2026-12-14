import type { Keyword } from '../../content/schema';
import type { GameState, PlayerId, TargetRef, Unit } from '../types';

export const heroRef = (player: PlayerId): TargetRef => ({ kind: 'hero', player });

export const unitRef = (u: Unit): TargetRef => ({ kind: 'unit', uid: u.uid });

export const sameRef = (a: TargetRef, b: TargetRef) =>
  a.kind === b.kind &&
  (a.kind === 'hero' ? a.player === (b as typeof a).player : a.uid === (b as typeof a).uid);

export const has = (u: Unit, k: Keyword) => u.keywords.includes(k);

export const atk = (u: Unit) => Math.max(0, u.attack + u.mods.reduce((n, m) => n + m.attack, 0));

export const alive = (u: Unit) => u.health > 0;

/** Function form avoids TypeScript narrowing `phase` across calls that may end the game. */
export const isOver = (s: GameState) => s.phase === 'over';

/** Does `pid`'s opponent have a frozen unit (the Silk condition "if an enemy unit is frozen")? */
export const enemyHasFrozen = (s: GameState, pid: PlayerId) =>
  s.players[pid === 0 ? 1 : 0].board.some((u) => alive(u) && u.frozen);

export function findUnit(s: GameState, uid: number | undefined) {
  if (uid === undefined) return null;
  for (const p of s.players) {
    const index = p.board.findIndex((u) => u.uid === uid);
    if (index >= 0) return { unit: p.board[index]!, player: p.id, index };
  }
  return null;
}

export function attunementOf(s: GameState, pid: PlayerId) {
  return s.players[pid].board.reduce((n, u) => n + (alive(u) ? u.attunement : 0), 0);
}
