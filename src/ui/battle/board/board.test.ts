import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { getDB } from '../../../content/db';
import { EFFECTS } from './effects/registry';
import { pickBoard } from './pickBoard';
import { burstDelays, nextPause } from './schedule';
import { boardSignals } from './signals';

const db = getDB();

/** A small seeded random generator, so the checks are repeatable. */
function seeded(seed = 7) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 2 ** 32;
    return state / 2 ** 32;
  };
}

describe('ambient schedule', () => {
  it('waits a random time inside the range, mostly on the short side, never like a timer', () => {
    const rng = seeded();
    const pauses = Array.from({ length: 2000 }, () => nextPause(rng, [6, 24]));
    expect(Math.min(...pauses)).toBeGreaterThanOrEqual(6000);
    expect(Math.max(...pauses)).toBeLessThanOrEqual(24000);
    expect(new Set(pauses).size).toBeGreaterThan(1500);
    const short = pauses.filter((pause) => pause < 15000).length;
    expect(short).toBeGreaterThan(pauses.length * 0.6);
    // Long quiet spells still happen.
    expect(pauses.some((pause) => pause > 20000)).toBe(true);
  });

  it('sometimes sends a few in a row, each follower less likely', () => {
    expect(burstDelays(seeded(), 0)).toEqual([]);
    const rng = seeded(3);
    const sizes = Array.from({ length: 1000 }, () => burstDelays(rng, 0.5).length);
    const share = (followers: number) => sizes.filter((size) => size === followers).length / sizes.length;
    expect(share(0)).toBeGreaterThan(share(1));
    expect(share(1)).toBeGreaterThan(share(2));
  });
});

describe('board signals', () => {
  it('startles the field on a big hit and notices turns and wins', () => {
    const big = boardSignals(
      [
        { type: 'damage', target: { kind: 'hero', player: 1 }, amount: 3 },
        { type: 'death', player: 1, unit: 4, cardId: 'earth-badger-cub' },
      ],
      0,
    );
    expect(big).toContain('impact');
    expect(boardSignals([{ type: 'damage', target: { kind: 'hero', player: 1 }, amount: 1 }], 0)).toEqual([]);
    expect(boardSignals([{ type: 'turn', player: 1, turn: 2 }], 0)).toEqual(['turn']);
    expect(boardSignals([{ type: 'gameOver', winner: 0 }], 0)).toContain('win');
    expect(boardSignals([{ type: 'gameOver', winner: 1 }], 0)).not.toContain('win');
  });
});

describe('battlefields', () => {
  it('has at least five, each with a name, palette and some life', () => {
    expect(db.boards.length).toBeGreaterThanOrEqual(5);
    expect(new Set(db.boards.map((board) => board.id)).size).toBe(db.boards.length);
    for (const board of db.boards) {
      expect(board.ambient.length, board.id).toBeGreaterThan(0);
      for (const ambient of board.ambient) {
        expect(EFFECTS[ambient.effect], `${board.id}: ${ambient.effect}`).toBeTruthy();
      }
      if (board.art) {
        expect(board.art.image.replace(/\.(png|webp|jpe?g)$/, '')).toBe(`art/boards/${board.id}`);
        expect(existsSync(`public/${board.art.image}`), board.art.image).toBe(true);
      }
    }
  });

  it('picks a random one, never the same twice in a row', () => {
    const rng = seeded(11);
    let prev: string | undefined;
    const seen = new Set<string>();
    for (let pick = 0; pick < 300; pick++) {
      const id = pickBoard(db.boards, prev, rng);
      expect(id).not.toBe(prev);
      seen.add(id);
      prev = id;
    }
    expect(seen.size).toBe(db.boards.length);
  });
});
