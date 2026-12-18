import { describe, expect, it } from 'vitest';
import { applyAction, attackOf, newGame } from '.';
import {
  act,
  db,
  filler,
  give,
  heroTarget,
  passRound,
  put,
  setMana,
  startGame,
  unitOrFail,
  unitTarget,
} from './test/testkit';

describe('setup and turn structure', () => {
  it('deals 3 cards to the first player and 4 + the bonus card to the second', () => {
    const state = startGame();
    expect(state.phase).toBe('main');
    expect(state.turn).toBe(1);
    expect(state.players[0].hand).toHaveLength(4); // 3 + turn draw
    expect(state.players[1].hand).toHaveLength(5);
    expect(state.players[1].hand.some((card) => card.cardId === db.rules.secondPlayerBonusCard)).toBe(true);
    expect(state.players[0].mana).toBe(1);
  });

  it('mulligan replaces the chosen cards', () => {
    let state = newGame(db, {
      seed: 1,
      firstPlayer: 1,
      players: [
        { heroId: 'hero-fire', secondary: 'air', deck: filler(15, 'test-flick').concat(filler(15)) },
        { heroId: 'hero-water', secondary: 'earth', deck: filler() },
      ],
    });
    expect(state.phase).toBe('mulligan');
    const before = state.players[0].hand.map((card) => card.uid);
    state = act(state, { type: 'mulligan', player: 0, replace: before.slice(0, 2) });
    const after = state.players[0].hand.map((card) => card.uid);
    expect(after).toHaveLength(4);
    expect(after.filter((uid) => before.includes(uid))).toHaveLength(2);
    expect(state.phase).toBe('mulligan');
    state = act(state, { type: 'mulligan', player: 1, replace: [] });
    expect(state.phase).toBe('main');
    expect(state.active).toBe(1);
  });

  it('mana grows by one each turn up to the cap', () => {
    let state = startGame();
    for (let turn = 0; turn < 12; turn++) {
      state = passRound(state);
    }
    expect(state.players[0].maxMana).toBe(10);
    expect(state.players[0].mana).toBe(10);
  });

  it('fatigue grows when the deck is empty', () => {
    let state = startGame({ deck0: filler(4), deck1: filler(10) });
    expect(state.players[0].deck).toHaveLength(0);
    state = passRound(state);
    expect(state.players[0].health).toBe(29);
    state = passRound(state);
    expect(state.players[0].health).toBe(27);
  });

  it('burns cards drawn into a full hand', () => {
    let state = startGame();
    for (let card = 0; card < 6; card++) {
      give(state, 0, 'test-glimmer');
    }
    expect(state.players[0].hand).toHaveLength(10);
    state = passRound(state);
    expect(state.players[0].hand).toHaveLength(10);
    expect(state.players[0].graveyard).toHaveLength(1);
  });
});

describe('temporary effects and the game end', () => {
  it('Sandstorm lowers enemy attack until the caster next turn', () => {
    let state = startGame();
    setMana(state, 0, 10);
    const enemy = put(state, 1, 'test-scout');
    const balm = give(state, 0, 'test-balm');
    const dart = give(state, 0, 'test-dart');
    const mine = put(state, 0, 'test-filler');
    state = act(state, {
      type: 'fuse',
      first: { uid: balm.uid, target: unitTarget(mine) },
      second: { uid: dart.uid, target: heroTarget(1) },
    });
    expect(attackOf(unitOrFail(state, enemy.uid))).toBe(1);
    state = act(state, { type: 'endTurn' });
    expect(attackOf(unitOrFail(state, enemy.uid))).toBe(1);
    state = act(state, { type: 'endTurn' });
    expect(attackOf(unitOrFail(state, enemy.uid))).toBe(2);
  });

  it('ends the game when a hero falls', () => {
    let state = startGame();
    state.players[1].health = 2;
    setMana(state, 0, 2);
    state = act(state, { type: 'castSpell', uid: give(state, 0, 'test-flick').uid, target: heroTarget(1) });
    expect(state.phase).toBe('over');
    expect(state.winner).toBe(0);
    expect(applyAction(db, state, { type: 'endTurn' }).error?.code).toBe('gameOver');
  });
});
