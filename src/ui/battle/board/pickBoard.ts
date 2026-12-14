import type { BoardDef } from '../../../content/schema';

/**
 * The battlefield for a new battle: random, but never the same one twice in a row.
 * `?board=dungeon` (or board-dungeon) in the address forces one, for testing.
 */
export function pickBoard(boards: BoardDef[], previous?: string, rng: () => number = Math.random): string {
  const forced = globalThis.location?.search.match(/[?&]board=([a-z-]+)/)?.[1];
  const wanted = forced && boards.find((b) => b.id === forced || b.id === `board-${forced}`);
  if (wanted) return wanted.id;
  const pool = boards.length > 1 ? boards.filter((b) => b.id !== previous) : boards;
  return pool[Math.floor(rng() * pool.length)]!.id;
}
