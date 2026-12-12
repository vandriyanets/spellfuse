import { describe, expect, it } from 'vitest';
import { applyAction, atk, newGame, viewFor } from './engine';
import {
  act,
  db,
  filler,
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
} from './testkit';
import { HIDDEN } from './types';

describe('setup and turn structure', () => {
  it('deals 3 cards to the first player and 4 + the bonus card to the second', () => {
    const s = startGame();
    expect(s.phase).toBe('main');
    expect(s.turn).toBe(1);
    expect(s.players[0].hand).toHaveLength(4); // 3 + turn draw
    expect(s.players[1].hand).toHaveLength(5);
    expect(s.players[1].hand.some((c) => c.cardId === db.rules.secondPlayerBonusCard)).toBe(true);
    expect(s.players[0].mana).toBe(1);
  });

  it('mulligan replaces the chosen cards', () => {
    let s = newGame(db, {
      seed: 1,
      firstPlayer: 1,
      players: [
        { heroId: 'hero-fire', secondary: 'air', deck: filler(15, 'test-flick').concat(filler(15)) },
        { heroId: 'hero-water', secondary: 'earth', deck: filler() },
      ],
    });
    expect(s.phase).toBe('mulligan');
    const before = s.players[0].hand.map((c) => c.uid);
    s = act(s, { type: 'mulligan', player: 0, replace: before.slice(0, 2) });
    const after = s.players[0].hand.map((c) => c.uid);
    expect(after).toHaveLength(4);
    expect(after.filter((u) => before.includes(u))).toHaveLength(2);
    expect(s.phase).toBe('mulligan');
    s = act(s, { type: 'mulligan', player: 1, replace: [] });
    expect(s.phase).toBe('main');
    expect(s.active).toBe(1);
  });

  it('mana grows by one each turn up to the cap', () => {
    let s = startGame();
    for (let i = 0; i < 12; i++) s = passRound(s);
    expect(s.players[0].maxMana).toBe(10);
    expect(s.players[0].mana).toBe(10);
  });

  it('fatigue grows when the deck is empty', () => {
    let s = startGame({ deck0: filler(4), deck1: filler(10) });
    expect(s.players[0].deck).toHaveLength(0);
    s = passRound(s);
    expect(s.players[0].health).toBe(29);
    s = passRound(s);
    expect(s.players[0].health).toBe(27);
  });

  it('burns cards drawn into a full hand', () => {
    let s = startGame();
    for (let i = 0; i < 6; i++) give(s, 0, 'test-glimmer');
    expect(s.players[0].hand).toHaveLength(10);
    s = passRound(s);
    expect(s.players[0].hand).toHaveLength(10);
    expect(s.players[0].graveyard).toHaveLength(1);
  });
});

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

describe('Spell Fusion', () => {
  it('costs A + B - 1 and adds the Reaction (Fire+Fire = Blaze)', () => {
    let s = startGame();
    setMana(s, 0, 10);
    const enemy = put(s, 1, 'test-wall');
    const a = give(s, 0, 'test-flick'); // 1
    const b = give(s, 0, 'test-boil'); // 2
    s = act(s, { type: 'fuse', a: { uid: a.uid, target: H(1) }, b: { uid: b.uid, target: U(enemy) } });
    expect(s.players[0].mana).toBe(8);
    expect(s.players[1].health).toBe(30 - 2 - 3);
    expect(unit(s, enemy.uid)!.health).toBe(3);
    expect(lastEvents.some((e) => e.t === 'reaction' && e.reaction === 'blaze')).toBe(true);
  });

  it('only once per turn, and never with 0-cost spells', () => {
    let s = startGame();
    setMana(s, 0, 10);
    const [a, b, c, d] = ['test-glimmer', 'test-glimmer', 'test-glimmer', 'test-glimmer'].map((id) =>
      give(s, 0, id),
    );
    const spark = give(s, 0, 'token-spark');
    expect(
      tryAct(s, { type: 'fuse', a: { uid: spark.uid }, b: { uid: a!.uid }, prism: 'water+water' }).error,
    ).toMatch(/can't be fused/);
    s = act(s, { type: 'fuse', a: { uid: a!.uid }, b: { uid: b!.uid }, prism: 'water+water' });
    expect(
      tryAct(s, { type: 'fuse', a: { uid: c!.uid }, b: { uid: d!.uid }, prism: 'water+water' }).error,
    ).toMatch(/already/);
  });

  it('Arcane is a wildcard and Arcane+Arcane needs a Prism choice', () => {
    let s = startGame();
    setMana(s, 0, 10);
    const a = give(s, 0, 'test-glimmer');
    const b = give(s, 0, 'test-study');
    const hand = s.players[0].hand.length;
    s = act(s, { type: 'fuse', a: { uid: a.uid }, b: { uid: b.uid } });
    expect(lastEvents.some((e) => e.t === 'reaction' && e.reaction === 'tide')).toBe(true);
    expect(s.players[0].hand.length).toBe(hand - 2 + 1 + 2 + 1);

    let s2 = startGame();
    setMana(s2, 0, 10);
    const x = give(s2, 0, 'test-glimmer');
    const y = give(s2, 0, 'test-glimmer');
    expect(tryAct(s2, { type: 'fuse', a: { uid: x.uid }, b: { uid: y.uid } }).error).toMatch(/Prism/);
    s2 = act(s2, { type: 'fuse', a: { uid: x.uid }, b: { uid: y.uid }, prism: 'fire+fire' });
    expect(s2.players[1].health).toBe(27);
  });

  it('counts as two spells for Spellsong', () => {
    let s = startGame();
    setMana(s, 0, 10);
    const sprite = put(s, 0, 'test-sprite');
    const a = give(s, 0, 'test-glimmer');
    const b = give(s, 0, 'test-glimmer');
    s = act(s, { type: 'fuse', a: { uid: a.uid }, b: { uid: b.uid }, prism: 'water+water' });
    expect(unit(s, sprite.uid)!.attack).toBe(3);
  });
});

describe('Unit Infusion', () => {
  it('pays 2, grants the element trait and ascends on the second element', () => {
    let s = startGame();
    setMana(s, 0, 10);
    const mine = put(s, 0, 'test-wall'); // 3/6 Guardian
    const enemy = put(s, 1, 'test-matron'); // has Spellsong text
    const fire = give(s, 0, 'test-big-fire'); // a 6-cost spell infused for 2
    const water = give(s, 0, 'test-nip');
    s = act(s, { type: 'infuse', uid: fire.uid, unit: mine.uid });
    expect(s.players[0].mana).toBe(8);
    expect(unit(s, mine.uid)!.attack).toBe(5);
    expect(unit(s, mine.uid)!.ascended).toBe(false);
    s = act(s, { type: 'infuse', uid: water.uid, unit: mine.uid, reactionTarget: U(enemy) });
    const u = unit(s, mine.uid)!;
    expect(u.maxHealth).toBe(8);
    expect(u.keywords).toContain('lifebond');
    expect(u.ascended).toBe(true);
    expect(unit(s, enemy.uid)!.hushed).toBe(true); // Fire+Water = Steam
    expect(tryAct(s, { type: 'infuse', uid: give(s, 0, 'test-glimmer').uid, unit: mine.uid }).error).toMatch(
      /more/,
    );
  });
});

describe('Glyphs', () => {
  it('spring on the opponent turn and stay hidden from them', () => {
    let s = startGame();
    setMana(s, 0, 5);
    const snare = give(s, 0, 'test-snare');
    s = act(s, { type: 'setGlyph', uid: snare.uid });
    expect(s.players[0].glyphs).toHaveLength(1);
    expect(viewFor(s, 1).players[0].glyphs[0]!.cardId).toBe(HIDDEN);
    s = act(s, { type: 'endTurn' });
    setMana(s, 1, 5);
    const golem = give(s, 1, 'test-wall');
    s = act(s, { type: 'playUnit', uid: golem.uid });
    expect(s.players[0].glyphs).toHaveLength(0);
    expect(s.players[1].board[0]!.health).toBe(2);
  });

  it('a counter-glyph cancels a whole fusion', () => {
    let s = startGame();
    setMana(s, 0, 5);
    s = act(s, { type: 'setGlyph', uid: give(s, 0, 'test-counter').uid });
    s = act(s, { type: 'endTurn' });
    setMana(s, 1, 10);
    const a = give(s, 1, 'test-flick');
    const b = give(s, 1, 'test-flick');
    s = act(s, { type: 'fuse', a: { uid: a.uid, target: H(0) }, b: { uid: b.uid, target: H(0) } });
    expect(s.players[0].health).toBe(30);
    expect(s.players[1].mana).toBe(9);
    expect(lastEvents.some((e) => e.t === 'countered')).toBe(true);
  });

  it('an attack glyph that freezes the attacker cancels the attack', () => {
    let s = startGame();
    setMana(s, 0, 5);
    s = act(s, { type: 'setGlyph', uid: give(s, 0, 'test-pond').uid });
    s = act(s, { type: 'endTurn' });
    const attacker = put(s, 1, 'test-scout');
    s = act(s, { type: 'attack', attacker: attacker.uid, target: H(0) });
    expect(s.players[0].health).toBe(30);
    expect(unit(s, attacker.uid)!.frozen).toBe(true);
  });
});

describe('temporary effects and the game end', () => {
  it('Sandstorm lowers enemy attack until the caster next turn', () => {
    let s = startGame();
    setMana(s, 0, 10);
    const enemy = put(s, 1, 'test-scout');
    const a = give(s, 0, 'test-balm');
    const b = give(s, 0, 'test-dart');
    const mine = put(s, 0, 'test-filler');
    s = act(s, { type: 'fuse', a: { uid: a.uid, target: U(mine) }, b: { uid: b.uid, target: H(1) } });
    expect(atk(unit(s, enemy.uid)!)).toBe(1);
    s = act(s, { type: 'endTurn' });
    expect(atk(unit(s, enemy.uid)!)).toBe(1);
    s = act(s, { type: 'endTurn' });
    expect(atk(unit(s, enemy.uid)!)).toBe(2);
  });

  it('ends the game when a hero falls', () => {
    let s = startGame();
    s.players[1].health = 2;
    setMana(s, 0, 2);
    s = act(s, { type: 'castSpell', uid: give(s, 0, 'test-flick').uid, target: H(1) });
    expect(s.phase).toBe('over');
    expect(s.winner).toBe(0);
    expect(applyAction(db, s, { type: 'endTurn' }).error).toMatch(/over/);
  });
});
