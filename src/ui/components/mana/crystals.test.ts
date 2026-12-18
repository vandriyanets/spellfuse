import { describe, expect, it } from 'vitest';
import { manaCrystals } from './crystals';

const states = (...args: Parameters<typeof manaCrystals>) =>
  manaCrystals(...args).map((crystal) => crystal.state);
const base = { mana: 3, maxMana: 5, locked: 0, lockNext: 0 };

describe('manaCrystals', () => {
  it('shows available, spent and unearned crystals', () => {
    expect(states(base, 7)).toEqual(['full', 'full', 'full', 'spent', 'spent', 'socket', 'socket']);
  });

  it('marks the crystals a previewed cost would spend', () => {
    expect(states(base, 6, 2)).toEqual(['full', 'spend', 'spend', 'spent', 'spent', 'socket']);
  });

  it('marks the missing crystals when the cost is too high', () => {
    expect(states(base, 6, 5)).toEqual(['spend', 'spend', 'spend', 'short', 'short', 'socket']);
  });

  it('shows crystals locked by Overcharge at the top of the pool', () => {
    expect(states({ ...base, mana: 2, locked: 2 }, 6)).toEqual([
      'full',
      'full',
      'spent',
      'locked',
      'locked',
      'socket',
    ]);
  });

  it('warns about next turn locks on the crystals that will be locked', () => {
    const warn = manaCrystals({ ...base, lockNext: 2 }, 8).map((crystal) => crystal.warn);
    // Next turn the max is 6, so crystals 5 and 6 (indices 4, 5) get locked.
    expect(warn).toEqual([false, false, false, false, true, true, false, false]);
  });

  it('adds slots for bonus mana above the cap', () => {
    expect(states({ mana: 11, maxMana: 10, locked: 0, lockNext: 0 }, 10)).toHaveLength(11);
  });
});
