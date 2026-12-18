import { describe, expect, it } from 'vitest';
import { cloneState } from './clone';
import { cast, hazel, inHand, play, setWheel, wheel, wheelOf } from './test/seasonKit';
import { act, boardUnitAt, heroTarget, passRound, put, setMana, unitTarget } from './test/testkit';

describe('season blessings help only their keeper', () => {
  it('Spring: units she plays get +0/+1', () => {
    let state = play(hazel(), 'test-scout');
    expect(state.players[0].board[0]).toMatchObject({ health: 3, maxHealth: 3 });
    state = act(state, { type: 'endTurn' });
    setMana(state, 1, 10);
    state = play(state, 'test-scout', 1);
    expect(boardUnitAt(state, 1, -1).health).toBe(2);
  });

  it('Summer: her spells deal 1 more damage', () => {
    const state = hazel();
    setWheel(state, 'summer');
    expect(cast(state, 'test-flick', heroTarget(1)).players[1].health).toBe(27);
    expect(cast(hazel(), 'test-flick', heroTarget(1)).players[1].health).toBe(28);
  });

  it('Autumn: her Farewells trigger twice', () => {
    const autumn = hazel();
    setWheel(autumn, 'autumn');
    const autumnLeaf = put(autumn, 0, 'test-leafdrop');
    expect(cast(autumn, 'test-flick', unitTarget(autumnLeaf)).players[0].armor).toBe(4);
    const spring = hazel();
    const springLeaf = put(spring, 0, 'test-leafdrop');
    expect(cast(spring, 'test-flick', unitTarget(springLeaf)).players[0].armor).toBe(2);
  });

  it('Winter: she gains 2 Armor at her Dusk', () => {
    const state = hazel();
    setWheel(state, 'winter');
    const after = act(state, { type: 'endTurn' });
    expect(after.players[0].armor).toBe(2);
    expect(act(after, { type: 'endTurn' }).players[1].armor).toBe(0);
  });
});

describe('Perennial', () => {
  it('a fainted Perennial returns to hand when her Spring begins', () => {
    let state = hazel();
    const bulb = put(state, 0, 'test-bulb');
    state = cast(state, 'test-flick', unitTarget(bulb));
    expect(wheel(state).buried).toEqual(['test-bulb']);
    expect(inHand(state, 'test-bulb')).toBe(false);
    setWheel(state, 'winter', 1);
    state = passRound(state);
    expect(wheel(state)).toMatchObject({ current: 'spring', buried: [] });
    expect(inHand(state, 'test-bulb')).toBe(true);
  });

  it('does nothing for a mage without the Wheel', () => {
    const state = hazel();
    const bulb = put(state, 1, 'test-bulb');
    const after = cast(state, 'test-flick', unitTarget(bulb));
    expect(after.players[1].board).toHaveLength(0);
    expect(after.players[1].season).toBeNull();
  });

  it('clones the wheel with the state', () => {
    const state = hazel();
    const copy = cloneState(state);
    wheelOf(copy, 0).buried.push('test-bulb');
    wheelOf(copy, 0).current = 'autumn';
    expect(wheel(state)).toEqual({ current: 'spring', turnsLeft: 2, buried: [] });
  });
});
