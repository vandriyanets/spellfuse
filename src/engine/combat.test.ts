import { describe, expect, it } from 'vitest';
import {
  act,
  boardUnitAt,
  give,
  heroTarget,
  put,
  setMana,
  startGame,
  tryAct,
  unit,
  unitOrFail,
  unitTarget,
} from './test/testkit';

describe('units and combat', () => {
  it('forces attacks into Guardians unless Ranged', () => {
    const state = startGame();
    const mine = put(state, 0, 'test-scout');
    const archer = put(state, 0, 'test-archer');
    const guard = put(state, 1, 'test-guard');
    expect(tryAct(state, { type: 'attack', attacker: mine.uid, target: heroTarget(1) }).error?.code).toBe(
      'guardianFirst',
    );
    expect(
      tryAct(state, { type: 'attack', attacker: archer.uid, target: heroTarget(1) }).error,
    ).toBeUndefined();
    const after = act(state, { type: 'attack', attacker: mine.uid, target: unitTarget(guard) });
    expect(unitOrFail(after, guard.uid).health).toBe(2);
    expect(unitOrFail(after, mine.uid).health).toBe(1);
  });

  it('deals damage simultaneously and removes the dead', () => {
    const state = startGame();
    const scout = put(state, 0, 'test-scout'); // 2/2
    const hedgehog = put(state, 1, 'test-hedgehog'); // 2/2, Farewell: 1 dmg to random enemy unit
    const guard = put(state, 0, 'test-guard'); // 1/4
    const after = act(state, { type: 'attack', attacker: scout.uid, target: unitTarget(hedgehog) });
    expect(unit(after, scout.uid)).toBeUndefined();
    expect(unit(after, hedgehog.uid)).toBeUndefined();
    expect(unitOrFail(after, guard.uid).health).toBe(3); // hit by the hedgehog's Farewell
  });

  it('Barrier prevents the first damage', () => {
    const state = startGame();
    const scout = put(state, 0, 'test-scout');
    const beetle = put(state, 1, 'test-beetle');
    const after = act(state, { type: 'attack', attacker: scout.uid, target: unitTarget(beetle) });
    expect(unitOrFail(after, beetle.uid).health).toBe(1);
    expect(unitOrFail(after, beetle.uid).keywords).not.toContain('barrier');
    expect(unitOrFail(after, scout.uid).health).toBe(1);
  });

  it('units cannot attack the turn they are played unless Swift', () => {
    let state = startGame();
    setMana(state, 0, 5);
    const slow = give(state, 0, 'test-filler');
    const fast = give(state, 0, 'test-scout');
    state = act(state, { type: 'playUnit', uid: slow.uid });
    state = act(state, { type: 'playUnit', uid: fast.uid });
    const slowUnit = boardUnitAt(state, 0, 0);
    const swiftUnit = boardUnitAt(state, 0, 1);
    expect(
      tryAct(state, { type: 'attack', attacker: slowUnit.uid, target: heroTarget(1) }).error,
    ).toBeTruthy();
    expect(
      tryAct(state, { type: 'attack', attacker: swiftUnit.uid, target: heroTarget(1) }).error,
    ).toBeUndefined();
  });

  it('respects the board limit', () => {
    const state = startGame();
    for (let slot = 0; slot < 6; slot++) {
      put(state, 0, 'test-filler');
    }
    const extra = give(state, 0, 'test-filler');
    expect(tryAct(state, { type: 'playUnit', uid: extra.uid }).error?.code).toBe('boardFull');
  });

  it('Lifebond heals the hero by the damage dealt', () => {
    const state = startGame();
    state.players[0].health = 20;
    const heron = put(state, 0, 'test-heron');
    const after = act(state, { type: 'attack', attacker: heron.uid, target: heroTarget(1) });
    expect(after.players[0].health).toBe(22);
    expect(after.players[1].health).toBe(28);
  });

  it('Freeze makes a unit skip its next attack, then it thaws', () => {
    let state = startGame();
    setMana(state, 0, 3);
    const enemy = put(state, 1, 'test-scout');
    const bird = give(state, 0, 'test-kingfisher');
    state = act(state, { type: 'playUnit', uid: bird.uid, target: unitTarget(enemy) });
    expect(unitOrFail(state, enemy.uid).frozen).toBe(true);
    state = act(state, { type: 'endTurn' });
    expect(tryAct(state, { type: 'attack', attacker: enemy.uid, target: heroTarget(0) }).error?.code).toBe(
      'unitFrozen',
    );
    state = act(state, { type: 'endTurn' });
    expect(unitOrFail(state, enemy.uid).frozen).toBe(false);
    state = act(state, { type: 'endTurn' });
    expect(
      tryAct(state, { type: 'attack', attacker: enemy.uid, target: heroTarget(0) }).error,
    ).toBeUndefined();
  });

  it('bounce returns a unit to its owner hand', () => {
    let state = startGame();
    setMana(state, 0, 3);
    const enemy = put(state, 1, 'test-scout');
    const puff = give(state, 0, 'test-puff');
    const handBefore = state.players[1].hand.length;
    state = act(state, { type: 'castSpell', uid: puff.uid, target: unitTarget(enemy) });
    expect(state.players[1].board).toHaveLength(0);
    expect(state.players[1].hand).toHaveLength(handBefore + 1);
  });
});
