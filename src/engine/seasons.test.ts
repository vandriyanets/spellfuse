import { describe, expect, it } from 'vitest';
import type { Season } from '../content/schema';
import { cast, hazel, play, setWheel, wheel } from './test/seasonKit';
import { act, boardUnitAt, db, lastEvents, passRound, put, startGame, unitOrFail } from './test/testkit';

describe('the Wheel of the Year', () => {
  it('belongs only to its keeper and turns to Spring at her first Dawn', () => {
    const state = hazel();
    expect(lastEvents).toContainEqual({ type: 'season', player: 0, season: 'spring' });
    expect(wheel(state)).toEqual({ current: 'spring', turnsLeft: 2, buried: [] });
    expect(state.players[1].season).toBeNull();
    expect(startGame().players[0].season).toBeNull();
  });

  it('keeps each season for two of her turns', () => {
    let state = hazel();
    const seen: Season[] = [wheel(state).current];
    for (let round = 0; round < 7; round++) {
      state = passRound(state);
      seen.push(wheel(state).current);
    }
    expect(seen).toEqual(['spring', 'spring', 'summer', 'summer', 'autumn', 'autumn', 'winter', 'winter']);
  });

  it('Turn the Page advances the season and grants the new season’s Gift', () => {
    let state = hazel();
    state = act(state, { type: 'heroPower' });
    expect(wheel(state)).toMatchObject({ current: 'summer', turnsLeft: 2 });
    // Sunbeam: damage to a random enemy (only the hero here), as tuned in seasons.json.
    const sunbeam = db.seasons.seasons.summer.gift.effects[0]?.amount ?? 0;
    expect(state.players[1].health).toBe(30 - sunbeam);
    expect(state.players[0].mana).toBe(8);

    const winter = hazel();
    setWheel(winter, 'winter');
    const spring = act(winter, { type: 'heroPower' });
    expect(spring.players[0].board.map((unit) => unit.cardId)).toEqual(['token-seedling']); // Sow
  });

  it('Preserve holds the season for one more Dawn', () => {
    let state = cast(hazel(), 'test-preserve');
    state = passRound(passRound(state));
    expect(wheel(state).current).toBe('spring');
    state = passRound(state);
    expect(wheel(state).current).toBe('summer');
  });

  it('fires “when the season turns” once per step, and “when Spring begins” only in Spring', () => {
    const state = hazel();
    setWheel(state, 'summer');
    const turner = put(state, 0, 'test-turner');
    const bloomer = put(state, 0, 'test-bloomer');
    const after = cast(state, 'test-year');
    expect(wheel(after).current).toBe('summer'); // a whole year
    expect(unitOrFail(after, turner.uid).attack).toBe(5);
    expect(unitOrFail(after, bloomer.uid).health).toBe(7);
  });

  it('setSeason jumps to a season and does nothing if it is already that season', () => {
    const state = hazel();
    const turner = put(state, 0, 'test-turner');
    let after = cast(state, 'test-first-frost');
    expect(wheel(after).current).toBe('winter');
    after = cast(after, 'test-first-frost');
    expect(unitOrFail(after, turner.uid).attack).toBe(2);
  });

  it('checks “In <season>” conditions against the keeper’s season', () => {
    const state = hazel();
    setWheel(state, 'winter');
    const winter = play(state, 'test-snowdrop');
    expect(boardUnitAt(winter, 0, 0).keywords).toContain('guardian');
    const spring = play(hazel(), 'test-snowdrop');
    expect(boardUnitAt(spring, 0, 0).keywords).not.toContain('guardian');
  });
});
