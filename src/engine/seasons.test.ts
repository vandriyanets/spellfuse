import { describe, expect, it } from 'vitest';
import type { Season } from '../content/schema';
import { cloneState } from './clone';
import { act, db, give, H, lastEvents, passRound, put, setMana, startGame, U, unit } from './test/testkit';
import type { GameState } from './types';

/** The Wheel of the Year: Hazel's seasons, Turn the Page, season triggers and Perennial. */
const hazel = () => {
  const s = startGame({ hero0: 'test-hero-seasons' });
  setMana(s, 0, 10);
  return s;
};
const wheel = (s: GameState) => s.players[0].season!;
const setWheel = (s: GameState, current: Season, turnsLeft = 2) => {
  wheel(s).current = current;
  wheel(s).turnsLeft = turnsLeft;
};
const cast = (s: GameState, cardId: string, target?: ReturnType<typeof H>) =>
  act(s, { type: 'castSpell', uid: give(s, 0, cardId).uid, target });
const play = (s: GameState, cardId: string, pid: 0 | 1 = 0) =>
  act(s, { type: 'playUnit', uid: give(s, pid, cardId).uid });

describe('the Wheel of the Year', () => {
  it('belongs only to its keeper and turns to Spring at her first Dawn', () => {
    const s = hazel();
    expect(lastEvents).toContainEqual({ t: 'season', player: 0, season: 'spring' });
    expect(wheel(s)).toEqual({ current: 'spring', turnsLeft: 2, buried: [] });
    expect(s.players[1].season).toBeNull();
    expect(startGame().players[0].season).toBeNull();
  });

  it('keeps each season for two of her turns', () => {
    let s = hazel();
    const seen: Season[] = [wheel(s).current];
    for (let i = 0; i < 7; i++) {
      s = passRound(s);
      seen.push(wheel(s).current);
    }
    expect(seen).toEqual(['spring', 'spring', 'summer', 'summer', 'autumn', 'autumn', 'winter', 'winter']);
  });

  it('Turn the Page advances the season and grants the new season’s Gift', () => {
    let s = hazel();
    s = act(s, { type: 'heroPower' });
    expect(wheel(s)).toMatchObject({ current: 'summer', turnsLeft: 2 });
    // Sunbeam: damage to a random enemy (only the hero here), as tuned in seasons.json.
    const sunbeam = db.seasons.seasons.summer.gift.effects[0]!.amount!;
    expect(s.players[1].health).toBe(30 - sunbeam);
    expect(s.players[0].mana).toBe(8);

    const t = hazel();
    setWheel(t, 'winter');
    const next = act(t, { type: 'heroPower' });
    expect(next.players[0].board.map((u) => u.cardId)).toEqual(['token-seedling']); // Sow
  });

  it('Preserve holds the season for one more Dawn', () => {
    let s = cast(hazel(), 'test-preserve');
    s = passRound(passRound(s));
    expect(wheel(s).current).toBe('spring');
    s = passRound(s);
    expect(wheel(s).current).toBe('summer');
  });

  it('fires “when the season turns” once per step, and “when Spring begins” only in Spring', () => {
    const s = hazel();
    setWheel(s, 'summer');
    const turner = put(s, 0, 'test-turner');
    const bloomer = put(s, 0, 'test-bloomer');
    const next = cast(s, 'test-year');
    expect(wheel(next).current).toBe('summer'); // a whole year
    expect(unit(next, turner.uid)!.attack).toBe(5);
    expect(unit(next, bloomer.uid)!.health).toBe(7);
  });

  it('setSeason jumps to a season and does nothing if it is already that season', () => {
    const s = hazel();
    const turner = put(s, 0, 'test-turner');
    let next = cast(s, 'test-first-frost');
    expect(wheel(next).current).toBe('winter');
    next = cast(next, 'test-first-frost');
    expect(unit(next, turner.uid)!.attack).toBe(2);
  });

  it('checks “In <season>” conditions against the keeper’s season', () => {
    const s = hazel();
    setWheel(s, 'winter');
    const next = play(s, 'test-snowdrop');
    expect(next.players[0].board[0]!.keywords).toContain('guardian');
    const spring = play(hazel(), 'test-snowdrop');
    expect(spring.players[0].board[0]!.keywords).not.toContain('guardian');
  });
});

describe('season blessings help only their keeper', () => {
  it('Spring: units she plays get +0/+1', () => {
    let s = play(hazel(), 'test-scout');
    expect(s.players[0].board[0]).toMatchObject({ health: 3, maxHealth: 3 });
    s = act(s, { type: 'endTurn' });
    setMana(s, 1, 10);
    s = play(s, 'test-scout', 1);
    expect(s.players[1].board.at(-1)!.health).toBe(2);
  });

  it('Summer: her spells deal 1 more damage', () => {
    const s = hazel();
    setWheel(s, 'summer');
    expect(cast(s, 'test-flick', H(1)).players[1].health).toBe(27);
    expect(cast(hazel(), 'test-flick', H(1)).players[1].health).toBe(28);
  });

  it('Autumn: her Farewells trigger twice', () => {
    const s = hazel();
    setWheel(s, 'autumn');
    const leaf = put(s, 0, 'test-leafdrop');
    expect(cast(s, 'test-flick', U(leaf)).players[0].armor).toBe(4);
    const t = hazel();
    const leaf2 = put(t, 0, 'test-leafdrop');
    expect(cast(t, 'test-flick', U(leaf2)).players[0].armor).toBe(2);
  });

  it('Winter: she gains 2 Armor at her Dusk', () => {
    const s = hazel();
    setWheel(s, 'winter');
    const next = act(s, { type: 'endTurn' });
    expect(next.players[0].armor).toBe(2);
    expect(act(next, { type: 'endTurn' }).players[1].armor).toBe(0);
  });
});

describe('Perennial', () => {
  it('a fainted Perennial returns to hand when her Spring begins', () => {
    let s = hazel();
    const bulb = put(s, 0, 'test-bulb');
    s = cast(s, 'test-flick', U(bulb));
    expect(wheel(s).buried).toEqual(['test-bulb']);
    expect(s.players[0].hand.some((c) => c.cardId === 'test-bulb')).toBe(false);
    setWheel(s, 'winter', 1);
    s = passRound(s);
    expect(wheel(s)).toMatchObject({ current: 'spring', buried: [] });
    expect(s.players[0].hand.some((c) => c.cardId === 'test-bulb')).toBe(true);
  });

  it('does nothing for a mage without the Wheel', () => {
    const s = hazel();
    const bulb = put(s, 1, 'test-bulb');
    const next = cast(s, 'test-flick', U(bulb));
    expect(next.players[1].board).toHaveLength(0);
    expect(next.players[1].season).toBeNull();
  });

  it('clones the wheel with the state', () => {
    const s = hazel();
    const c = cloneState(s);
    c.players[0].season!.buried.push('test-bulb');
    c.players[0].season!.current = 'autumn';
    expect(wheel(s)).toEqual({ current: 'spring', turnsLeft: 2, buried: [] });
  });
});
