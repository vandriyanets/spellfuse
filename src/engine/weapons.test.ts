import { describe, expect, it } from 'vitest';
import { cloneState } from './clone';
import {
  act,
  boardUnitAt,
  db,
  emitted,
  give,
  heroTarget,
  lastEvents,
  passRound,
  put,
  setMana,
  startGame,
  tryAct,
  unitOrFail,
  unitTarget,
} from './test/testkit';
import type { GameState, Weapon } from './types';

const weaponOf = (state: GameState): Weapon => {
  const weapon = state.players[0].weapon;
  if (!weapon) {
    throw new Error('player 0 holds no weapon');
  }
  return weapon;
};

/** Bramwell (the weapon-wielding Nature mage) against the Earth mage, holding `weaponId`. */
function armed(weaponId = 'test-sword'): GameState {
  let state = startGame({ hero0: 'hero-nature' });
  setMana(state, 0, 10);
  const weapon = give(state, 0, weaponId);
  state = act(state, { type: 'equip', uid: weapon.uid });
  return state;
}
const swing = (state: GameState, target = heroTarget(1)): GameState =>
  act(state, { type: 'heroAttack', target });

describe('weapons and hero attacks', () => {
  it('equips a weapon from hand and swings it at the enemy hero', () => {
    let state = armed();
    expect(state.players[0].weapon).toMatchObject({ cardId: 'test-sword', attack: 3, durability: 2 });
    expect(state.players[0].mana).toBe(8);
    state = swing(state);
    expect(state.players[1].health).toBe(27);
    expect(weaponOf(state).durability).toBe(1);
    expect(lastEvents).toContainEqual(emitted('heroAttack'));
  });

  it('takes counter-damage from a unit, through armor first', () => {
    let state = armed();
    const wall = put(state, 1, 'test-wall'); // 3/6 Guardian
    state.players[0].armor = 2;
    state = swing(state, unitTarget(wall));
    expect(unitOrFail(state, wall.uid).health).toBe(3);
    expect(state.players[0].armor).toBe(0);
    expect(state.players[0].health).toBe(29);
  });

  it('attacks once per turn, again next turn, and breaks at 0 Durability', () => {
    let state = swing(armed());
    expect(tryAct(state, { type: 'heroAttack', target: heroTarget(1) }).error?.code).toBe('heroAttacked');
    state = passRound(state);
    state = swing(state);
    expect(state.players[0].weapon).toBeNull();
    expect(lastEvents).toContainEqual(emitted('weaponBreak'));
    expect(state.players[0].graveyard).toContain('test-sword');
    state = passRound(state);
    expect(tryAct(state, { type: 'heroAttack', target: heroTarget(1) }).error?.code).toBe('needWeapon');
  });

  it('must hit Guardians first unless the weapon is Ranged', () => {
    const state = armed();
    put(state, 1, 'test-guard');
    expect(tryAct(state, { type: 'heroAttack', target: heroTarget(1) }).error?.code).toBe('guardianFirst');
    const bow = give(state, 0, 'test-bow');
    const guard = boardUnitAt(state, 1, 0);
    const after = act(state, { type: 'equip', uid: bow.uid, target: unitTarget(guard) });
    expect(lastEvents).toContainEqual(emitted('weaponBreak', { cardId: 'test-sword' }));
    expect(unitOrFail(after, guard.uid).health).toBe(3); // Equip: 1 damage
    expect(tryAct(after, { type: 'heroAttack', target: heroTarget(1) }).error).toBeUndefined();
  });

  it('Lifebond weapons heal the hero for the damage dealt', () => {
    let state = armed('test-leech');
    state.players[0].health = 20;
    state = swing(state);
    expect(state.players[0].health).toBe(22);
  });

  it('only the weapon-wielding mage can equip, and weapons cannot be infused', () => {
    const state = startGame();
    setMana(state, 0, 10);
    const sword = give(state, 0, 'test-sword');
    expect(tryAct(state, { type: 'equip', uid: sword.uid }).error?.code).toBe('cannotWield');
    const after = armed();
    const ally = put(after, 0, 'test-guard');
    const spare = give(after, 0, 'test-sword');
    expect(tryAct(after, { type: 'infuse', uid: spare.uid, unit: ally.uid }).error?.code).toBe(
      'onlySpellsInfuse',
    );
  });

  it('buffs the held weapon, checks "if you have a weapon", and equips from effects', () => {
    let state = startGame({ hero0: 'hero-nature' });
    setMana(state, 0, 10);
    const ifArmed = give(state, 0, 'test-if-armed');
    const hand = state.players[0].hand.length;
    state = act(state, { type: 'castSpell', uid: ifArmed.uid });
    expect(state.players[0].hand.length).toBe(hand - 1); // no weapon: no draw
    const smith = give(state, 0, 'test-smith');
    state = act(state, { type: 'playUnit', uid: smith.uid });
    expect(state.players[0].weapon).toMatchObject({
      cardId: 'token-bramble-blade',
      attack: 2,
      durability: 2,
    });
    const hone = give(state, 0, 'test-hone');
    state = act(state, { type: 'castSpell', uid: hone.uid });
    expect(state.players[0].weapon).toMatchObject({ attack: 3, durability: 3 });
  });

  it("Bramwell's hero power equips a Thorn Switch", () => {
    let state = startGame({ hero0: 'hero-nature' });
    setMana(state, 0, 2);
    state = act(state, { type: 'heroPower' });
    const thornSwitch = db.cards.get('token-thorn-switch');
    expect(state.players[0].weapon).toMatchObject({
      cardId: 'token-thorn-switch',
      attack: thornSwitch?.attack,
      durability: thornSwitch?.durability,
    });
    expect(state.players[0].graveyard).not.toContain('token-thorn-switch');
  });

  it('does not set off "when an enemy unit attacks" glyphs', () => {
    let state = armed();
    state.players[1].glyphs.push({ uid: state.nextUid++, cardId: 'test-pond', setTurn: 0 });
    state = swing(state);
    expect(state.players[1].glyphs).toHaveLength(1);
    expect(state.players[1].health).toBe(27);
  });

  it('a hero can die to counter-damage', () => {
    let state = armed();
    const wall = put(state, 1, 'test-wall');
    state.players[0].health = 2;
    state = swing(state, unitTarget(wall));
    expect(state.phase).toBe('over');
    expect(state.winner).toBe(1);
  });

  it('clones weapons so search states stay independent', () => {
    const state = armed();
    const copy = cloneState(state);
    weaponOf(copy).durability = 0;
    expect(weaponOf(state).durability).toBe(2);
  });
});
