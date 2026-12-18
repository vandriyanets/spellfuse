import { describe, expect, it } from 'vitest';
import { act, give, put, setMana, startGame, tryAct, unitOrFail, unitTarget } from './test/testkit';

describe('Unit Infusion', () => {
  it('pays 2, grants the element trait and ascends on the second element', () => {
    let state = startGame();
    setMana(state, 0, 10);
    const mine = put(state, 0, 'test-wall'); // 3/6 Guardian
    const enemy = put(state, 1, 'test-matron'); // has Spellsong text
    const fire = give(state, 0, 'test-big-fire'); // a 6-cost spell infused for 2
    const water = give(state, 0, 'test-nip');
    state = act(state, { type: 'infuse', uid: fire.uid, unit: mine.uid });
    expect(state.players[0].mana).toBe(8);
    expect(unitOrFail(state, mine.uid).attack).toBe(5);
    expect(unitOrFail(state, mine.uid).ascended).toBe(false);
    state = act(state, { type: 'infuse', uid: water.uid, unit: mine.uid, reactionTarget: unitTarget(enemy) });
    const infused = unitOrFail(state, mine.uid);
    expect(infused.maxHealth).toBe(8);
    expect(infused.keywords).toContain('lifebond');
    expect(infused.ascended).toBe(true);
    expect(unitOrFail(state, enemy.uid).hushed).toBe(true); // Fire+Water = Steam
    expect(
      tryAct(state, { type: 'infuse', uid: give(state, 0, 'test-glimmer').uid, unit: mine.uid }).error?.code,
    ).toBe('infusionsFull');
  });
});
