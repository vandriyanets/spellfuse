import type { BoardDef } from '../../../content/schema';

/**
 * The battlefield for a new battle: random, but never the same one twice in a row.
 * `?board=dungeon` (or board-dungeon) in the address forces one, for testing.
 */
export function pickBoard(boards: BoardDef[], previous?: string, rng: () => number = Math.random): string {
  const forced = globalThis.location?.search.match(/[?&]board=([a-z-]+)/)?.[1];
  const wanted = forced && boards.find((board) => board.id === forced || board.id === `board-${forced}`);
  if (wanted) {
    return wanted.id;
  }
  const pool = boards.length > 1 ? boards.filter((board) => board.id !== previous) : boards;
  const picked = pool[Math.floor(rng() * pool.length)] ?? boards[0];
  if (!picked) {
    throw new Error('No battlefields in boards.json');
  }
  return picked.id;
}
