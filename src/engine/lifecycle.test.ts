import { describe, expect, it } from 'vitest';
import { applyAction, atk, newGame } from '.';
import { act, db, filler, give, H, passRound, put, setMana, startGame, U, unit } from './test/testkit';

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
