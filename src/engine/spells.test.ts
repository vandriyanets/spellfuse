import { describe, expect, it } from 'vitest';
import { act, give, H, passRound, put, setMana, startGame, tryAct, U, unit } from './test/testkit';

describe('spells, attunement, overcharge, echo', () => {
  it('a targeted spell needs a valid target', () => {
    const s = startGame();
    setMana(s, 0, 5);
    const boil = give(s, 0, 'test-boil');
    expect(tryAct(s, { type: 'castSpell', uid: boil.uid }).error).toMatch(/target/);
  });

  it('Attunement adds to spell damage', () => {
    let s = startGame();
    setMana(s, 0, 5);
    put(s, 0, 'test-glowfly');
    const flick = give(s, 0, 'test-flick');
    s = act(s, { type: 'castSpell', uid: flick.uid, target: H(1) });
    expect(s.players[1].health).toBe(27);
  });

  it('Overcharge casts the stronger mode and locks crystals next turn', () => {
    let s = startGame();
    setMana(s, 0, 4);
    const enemy = put(s, 1, 'test-wall'); // 3/6
    const boil = give(s, 0, 'test-boil');
    s = act(s, { type: 'castSpell', uid: boil.uid, target: U(enemy), overcharge: true });
    expect(unit(s, enemy.uid)!.health).toBe(1);
    expect(s.players[0].lockNext).toBe(2);
    s = passRound(s);
    expect(s.players[0].locked).toBe(2);
    expect(s.players[0].mana).toBe(s.players[0].maxMana - 2);
  });

  it('Echo returns a pricier copy that vanishes at end of turn', () => {
    let s = startGame();
    setMana(s, 0, 9);
    const enemy = put(s, 1, 'test-wall');
    const cyc = give(s, 0, 'test-cyclone');
    s = act(s, { type: 'castSpell', uid: cyc.uid, target: U(enemy) });
    const copy = s.players[0].hand.find((c) => c.cardId === 'test-cyclone');
    expect(copy?.echo).toBe(true);
    const manaBefore = s.players[0].mana;
    s = act(s, { type: 'castSpell', uid: copy!.uid, target: U(enemy) });
    expect(s.players[0].mana).toBe(manaBefore - 4);
    expect(s.players[0].hand.some((c) => c.cardId === 'test-cyclone')).toBe(false); // copies don't echo again
    const enemy2 = put(s, 1, 'test-wall');
    const cyc2 = give(s, 0, 'test-cyclone');
    s = act(s, { type: 'castSpell', uid: cyc2.uid, target: U(enemy2) });
    expect(s.players[0].hand.some((c) => c.echo)).toBe(true);
    s = act(s, { type: 'endTurn' });
    expect(s.players[0].hand.some((c) => c.echo)).toBe(false);
  });

  it('hero power is once per turn', () => {
    let s = startGame();
    setMana(s, 0, 6);
    s = act(s, { type: 'heroPower', target: H(1) });
    expect(s.players[1].health).toBe(29);
    expect(tryAct(s, { type: 'heroPower', target: H(1) }).error).toMatch(/already/);
  });
});
