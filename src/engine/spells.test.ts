import { describe, expect, it } from 'vitest';
import {
  act,
  give,
  heroTarget,
  passRound,
  put,
  setMana,
  startGame,
  tryAct,
  unitOrFail,
  unitTarget,
} from './test/testkit';

describe('spells, attunement, overcharge, echo', () => {
  it('a targeted spell needs a valid target', () => {
    const state = startGame();
    setMana(state, 0, 5);
    const boil = give(state, 0, 'test-boil');
    expect(tryAct(state, { type: 'castSpell', uid: boil.uid }).error?.code).toBe('noValidTarget');
  });

  it('Attunement adds to spell damage', () => {
    let state = startGame();
    setMana(state, 0, 5);
    put(state, 0, 'test-glowfly');
    const flick = give(state, 0, 'test-flick');
    state = act(state, { type: 'castSpell', uid: flick.uid, target: heroTarget(1) });
    expect(state.players[1].health).toBe(27);
  });

  it('Overcharge casts the stronger mode and locks crystals next turn', () => {
    let state = startGame();
    setMana(state, 0, 4);
    const enemy = put(state, 1, 'test-wall'); // 3/6
    const boil = give(state, 0, 'test-boil');
    state = act(state, { type: 'castSpell', uid: boil.uid, target: unitTarget(enemy), overcharge: true });
    expect(unitOrFail(state, enemy.uid).health).toBe(1);
    expect(state.players[0].lockNext).toBe(2);
    state = passRound(state);
    expect(state.players[0].locked).toBe(2);
    expect(state.players[0].mana).toBe(state.players[0].maxMana - 2);
  });

  it('Echo returns a pricier copy that vanishes at end of turn', () => {
    let state = startGame();
    setMana(state, 0, 9);
    const enemy = put(state, 1, 'test-wall');
    const cyc = give(state, 0, 'test-cyclone');
    state = act(state, { type: 'castSpell', uid: cyc.uid, target: unitTarget(enemy) });
    const copy = state.players[0].hand.find((card) => card.cardId === 'test-cyclone');
    expect(copy?.echo).toBe(true);
    const manaBefore = state.players[0].mana;
    state = act(state, { type: 'castSpell', uid: copy?.uid ?? -1, target: unitTarget(enemy) });
    expect(state.players[0].mana).toBe(manaBefore - 4);
    expect(state.players[0].hand.some((card) => card.cardId === 'test-cyclone')).toBe(false); // copies don't echo again
    const enemy2 = put(state, 1, 'test-wall');
    const cyc2 = give(state, 0, 'test-cyclone');
    state = act(state, { type: 'castSpell', uid: cyc2.uid, target: unitTarget(enemy2) });
    expect(state.players[0].hand.some((card) => card.echo)).toBe(true);
    state = act(state, { type: 'endTurn' });
    expect(state.players[0].hand.some((card) => card.echo)).toBe(false);
  });

  it('hero power is once per turn', () => {
    let state = startGame();
    setMana(state, 0, 6);
    state = act(state, { type: 'heroPower', target: heroTarget(1) });
    expect(state.players[1].health).toBe(29);
    expect(tryAct(state, { type: 'heroPower', target: heroTarget(1) }).error?.code).toBe('powerUsed');
  });
});
