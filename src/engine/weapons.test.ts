import { describe, expect, it } from 'vitest';
import { cloneState } from './clone';
import {
  act,
  db,
  give,
  H,
  lastEvents,
  passRound,
  put,
  setMana,
  startGame,
  tryAct,
  U,
  unit,
} from './test/testkit';
import type { GameState } from './types';

/** Bramwell (the weapon-wielding Nature mage) against the Earth mage, holding `weaponId`. */
function armed(weaponId = 'test-sword') {
  let s = startGame({ hero0: 'hero-nature' });
  setMana(s, 0, 10);
  const w = give(s, 0, weaponId);
  s = act(s, { type: 'equip', uid: w.uid });
  return s;
}
const swing = (s: GameState, target = H(1)) => act(s, { type: 'heroAttack', target });

describe('weapons and hero attacks', () => {
  it('equips a weapon from hand and swings it at the enemy hero', () => {
    let s = armed();
    expect(s.players[0].weapon).toMatchObject({ cardId: 'test-sword', attack: 3, durability: 2 });
    expect(s.players[0].mana).toBe(8);
    s = swing(s);
    expect(s.players[1].health).toBe(27);
    expect(s.players[0].weapon!.durability).toBe(1);
    expect(lastEvents.some((e) => e.t === 'heroAttack')).toBe(true);
  });

  it('takes counter-damage from a unit, through armor first', () => {
    let s = armed();
    const wall = put(s, 1, 'test-wall'); // 3/6 Guardian
    s.players[0].armor = 2;
    s = swing(s, U(wall));
    expect(unit(s, wall.uid)!.health).toBe(3);
    expect(s.players[0].armor).toBe(0);
    expect(s.players[0].health).toBe(29);
  });

  it('attacks once per turn, again next turn, and breaks at 0 Durability', () => {
    let s = swing(armed());
    expect(tryAct(s, { type: 'heroAttack', target: H(1) }).error).toMatch(/again/);
    s = passRound(s);
    s = swing(s);
    expect(s.players[0].weapon).toBeNull();
    expect(lastEvents.some((e) => e.t === 'weaponBreak')).toBe(true);
    expect(s.players[0].graveyard).toContain('test-sword');
    s = passRound(s);
    expect(tryAct(s, { type: 'heroAttack', target: H(1) }).error).toMatch(/weapon/);
  });

  it('must hit Guardians first unless the weapon is Ranged', () => {
    const s = armed();
    put(s, 1, 'test-guard');
    expect(tryAct(s, { type: 'heroAttack', target: H(1) }).error).toMatch(/Guardian/);
    const bow = give(s, 0, 'test-bow');
    const s2 = act(s, { type: 'equip', uid: bow.uid, target: U(s.players[1].board[0]!) });
    expect(lastEvents.find((e) => e.t === 'weaponBreak')).toMatchObject({ cardId: 'test-sword' });
    expect(unit(s2, s.players[1].board[0]!.uid)!.health).toBe(3); // Equip: 1 damage
    expect(tryAct(s2, { type: 'heroAttack', target: H(1) }).error).toBeUndefined();
  });

  it('Lifebond weapons heal the hero for the damage dealt', () => {
    let s = armed('test-leech');
    s.players[0].health = 20;
    s = swing(s);
    expect(s.players[0].health).toBe(22);
  });

  it('only the weapon-wielding mage can equip, and weapons cannot be infused', () => {
    const s = startGame();
    setMana(s, 0, 10);
    const w = give(s, 0, 'test-sword');
    expect(tryAct(s, { type: 'equip', uid: w.uid }).error).toMatch(/cannot wield/);
    const s2 = armed();
    const ally = put(s2, 0, 'test-guard');
    const w2 = give(s2, 0, 'test-sword');
    expect(tryAct(s2, { type: 'infuse', uid: w2.uid, unit: ally.uid }).error).toMatch(/infused/);
  });

  it('buffs the held weapon, checks "if you have a weapon", and equips from effects', () => {
    let s = startGame({ hero0: 'hero-nature' });
    setMana(s, 0, 10);
    const ifArmed = give(s, 0, 'test-if-armed');
    const hand = s.players[0].hand.length;
    s = act(s, { type: 'castSpell', uid: ifArmed.uid });
    expect(s.players[0].hand.length).toBe(hand - 1); // no weapon: no draw
    const smith = give(s, 0, 'test-smith');
    s = act(s, { type: 'playUnit', uid: smith.uid });
    expect(s.players[0].weapon).toMatchObject({ cardId: 'token-bramble-blade', attack: 2, durability: 2 });
    const hone = give(s, 0, 'test-hone');
    s = act(s, { type: 'castSpell', uid: hone.uid });
    expect(s.players[0].weapon).toMatchObject({ attack: 3, durability: 3 });
  });

  it("Bramwell's hero power equips a Thorn Switch", () => {
    let s = startGame({ hero0: 'hero-nature' });
    setMana(s, 0, 2);
    s = act(s, { type: 'heroPower' });
    const tok = db.cards.get('token-thorn-switch')!;
    expect(s.players[0].weapon).toMatchObject({
      cardId: tok.id,
      attack: tok.attack,
      durability: tok.durability,
    });
    expect(s.players[0].graveyard).not.toContain('token-thorn-switch');
  });

  it('does not set off "when an enemy unit attacks" glyphs', () => {
    let s = armed();
    s.players[1].glyphs.push({ uid: s.nextUid++, cardId: 'test-pond', setTurn: 0 });
    s = swing(s);
    expect(s.players[1].glyphs).toHaveLength(1);
    expect(s.players[1].health).toBe(27);
  });

  it('a hero can die to counter-damage', () => {
    let s = armed();
    const wall = put(s, 1, 'test-wall');
    s.players[0].health = 2;
    s = swing(s, U(wall));
    expect(s.phase).toBe('over');
    expect(s.winner).toBe(1);
  });

  it('clones weapons so search states stay independent', () => {
    const s = armed();
    const copy = cloneState(s);
    copy.players[0].weapon!.durability = 0;
    expect(s.players[0].weapon!.durability).toBe(2);
  });
});
