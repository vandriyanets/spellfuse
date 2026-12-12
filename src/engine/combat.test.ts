import { describe, expect, it } from 'vitest';
import { act, give, H, put, setMana, startGame, tryAct, U, unit } from './test/testkit';

describe('units and combat', () => {
  it('forces attacks into Guardians unless Ranged', () => {
    const s = startGame();
    const mine = put(s, 0, 'test-scout');
    const archer = put(s, 0, 'test-archer');
    const guard = put(s, 1, 'test-guard');
    expect(tryAct(s, { type: 'attack', attacker: mine.uid, target: H(1) }).error).toMatch(/Guardian/);
    expect(tryAct(s, { type: 'attack', attacker: archer.uid, target: H(1) }).error).toBeUndefined();
    const s2 = act(s, { type: 'attack', attacker: mine.uid, target: U(guard) });
    expect(unit(s2, guard.uid)!.health).toBe(2);
    expect(unit(s2, mine.uid)!.health).toBe(1);
  });

  it('deals damage simultaneously and removes the dead', () => {
    const s = startGame();
    const a = put(s, 0, 'test-scout'); // 2/2
    const b = put(s, 1, 'test-hedgehog'); // 2/2, Farewell: 1 dmg to random enemy unit
    const c = put(s, 0, 'test-guard'); // 1/4
    const s2 = act(s, { type: 'attack', attacker: a.uid, target: U(b) });
    expect(unit(s2, a.uid)).toBeUndefined();
    expect(unit(s2, b.uid)).toBeUndefined();
    expect(unit(s2, c.uid)!.health).toBe(3); // hit by the hedgehog's Farewell
  });

  it('Barrier prevents the first damage', () => {
    const s = startGame();
    const a = put(s, 0, 'test-scout');
    const beetle = put(s, 1, 'test-beetle');
    const s2 = act(s, { type: 'attack', attacker: a.uid, target: U(beetle) });
    expect(unit(s2, beetle.uid)!.health).toBe(1);
    expect(unit(s2, beetle.uid)!.keywords).not.toContain('barrier');
    expect(unit(s2, a.uid)!.health).toBe(1);
  });

  it('units cannot attack the turn they are played unless Swift', () => {
    let s = startGame();
    setMana(s, 0, 5);
    const slow = give(s, 0, 'test-filler');
    const fast = give(s, 0, 'test-scout');
    s = act(s, { type: 'playUnit', uid: slow.uid });
    s = act(s, { type: 'playUnit', uid: fast.uid });
    const [u1, u2] = s.players[0].board;
    expect(tryAct(s, { type: 'attack', attacker: u1!.uid, target: H(1) }).error).toBeTruthy();
    expect(tryAct(s, { type: 'attack', attacker: u2!.uid, target: H(1) }).error).toBeUndefined();
  });

  it('respects the board limit', () => {
    const s = startGame();
    for (let i = 0; i < 6; i++) put(s, 0, 'test-filler');
    const c = give(s, 0, 'test-filler');
    expect(tryAct(s, { type: 'playUnit', uid: c.uid }).error).toMatch(/full/);
  });

  it('Lifebond heals the hero by the damage dealt', () => {
    const s = startGame();
    s.players[0].health = 20;
    const heron = put(s, 0, 'test-heron');
    const s2 = act(s, { type: 'attack', attacker: heron.uid, target: H(1) });
    expect(s2.players[0].health).toBe(22);
    expect(s2.players[1].health).toBe(28);
  });

  it('Freeze makes a unit skip its next attack, then it thaws', () => {
    let s = startGame();
    setMana(s, 0, 3);
    const enemy = put(s, 1, 'test-scout');
    const bird = give(s, 0, 'test-kingfisher');
    s = act(s, { type: 'playUnit', uid: bird.uid, target: U(enemy) });
    expect(unit(s, enemy.uid)!.frozen).toBe(true);
    s = act(s, { type: 'endTurn' });
    expect(tryAct(s, { type: 'attack', attacker: enemy.uid, target: H(0) }).error).toMatch(/frozen/);
    s = act(s, { type: 'endTurn' });
    expect(unit(s, enemy.uid)!.frozen).toBe(false);
    s = act(s, { type: 'endTurn' });
    expect(tryAct(s, { type: 'attack', attacker: enemy.uid, target: H(0) }).error).toBeUndefined();
  });

  it('bounce returns a unit to its owner hand', () => {
    let s = startGame();
    setMana(s, 0, 3);
    const enemy = put(s, 1, 'test-scout');
    const puff = give(s, 0, 'test-puff');
    const handBefore = s.players[1].hand.length;
    s = act(s, { type: 'castSpell', uid: puff.uid, target: U(enemy) });
    expect(s.players[1].board).toHaveLength(0);
    expect(s.players[1].hand).toHaveLength(handBefore + 1);
  });
});
