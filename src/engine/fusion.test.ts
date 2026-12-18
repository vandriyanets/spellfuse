import { describe, expect, it } from 'vitest';
import {
  act,
  emitted,
  give,
  heroTarget,
  lastEvents,
  put,
  setMana,
  startGame,
  tryAct,
  unitOrFail,
  unitTarget,
} from './test/testkit';

describe('Spell Fusion', () => {
  it('costs A + B - 1 and adds the Reaction (Fire+Fire = Blaze)', () => {
    let state = startGame();
    setMana(state, 0, 10);
    const enemy = put(state, 1, 'test-wall');
    const flick = give(state, 0, 'test-flick'); // 1
    const boil = give(state, 0, 'test-boil'); // 2
    state = act(state, {
      type: 'fuse',
      first: { uid: flick.uid, target: heroTarget(1) },
      second: { uid: boil.uid, target: unitTarget(enemy) },
    });
    expect(state.players[0].mana).toBe(8);
    expect(state.players[1].health).toBe(30 - 2 - 3);
    expect(unitOrFail(state, enemy.uid).health).toBe(3);
    expect(lastEvents).toContainEqual(emitted('reaction', { reaction: 'blaze' }));
  });

  it('only once per turn, and never with 0-cost spells', () => {
    let state = startGame();
    setMana(state, 0, 10);
    const [first, second, third, fourth] = Array.from({ length: 4 }, () => give(state, 0, 'test-glimmer'));
    if (!first || !second || !third || !fourth) {
      throw new Error('expected four glimmers');
    }
    const spark = give(state, 0, 'token-spark');
    const withSpark = tryAct(state, {
      type: 'fuse',
      first: { uid: spark.uid },
      second: { uid: first.uid },
      prism: 'water+water',
    });
    expect(withSpark.error?.code).toBe('cannotFuse');
    state = act(state, {
      type: 'fuse',
      first: { uid: first.uid },
      second: { uid: second.uid },
      prism: 'water+water',
    });
    const again = tryAct(state, {
      type: 'fuse',
      first: { uid: third.uid },
      second: { uid: fourth.uid },
      prism: 'water+water',
    });
    expect(again.error?.code).toBe('alreadyFused');
  });

  it('Arcane is a wildcard and Arcane+Arcane needs a Prism choice', () => {
    let state = startGame();
    setMana(state, 0, 10);
    const glimmer = give(state, 0, 'test-glimmer');
    const study = give(state, 0, 'test-study');
    const hand = state.players[0].hand.length;
    state = act(state, { type: 'fuse', first: { uid: glimmer.uid }, second: { uid: study.uid } });
    expect(lastEvents).toContainEqual(emitted('reaction', { reaction: 'tide' }));
    expect(state.players[0].hand.length).toBe(hand - 2 + 1 + 2 + 1);

    let prismGame = startGame();
    setMana(prismGame, 0, 10);
    const left = give(prismGame, 0, 'test-glimmer');
    const right = give(prismGame, 0, 'test-glimmer');
    const unchosen = tryAct(prismGame, {
      type: 'fuse',
      first: { uid: left.uid },
      second: { uid: right.uid },
    });
    expect(unchosen.error?.code).toBe('choosePrism');
    prismGame = act(prismGame, {
      type: 'fuse',
      first: { uid: left.uid },
      second: { uid: right.uid },
      prism: 'fire+fire',
    });
    expect(prismGame.players[1].health).toBe(27);
  });

  it('counts as two spells for Spellsong', () => {
    let state = startGame();
    setMana(state, 0, 10);
    const sprite = put(state, 0, 'test-sprite');
    const first = give(state, 0, 'test-glimmer');
    const second = give(state, 0, 'test-glimmer');
    state = act(state, {
      type: 'fuse',
      first: { uid: first.uid },
      second: { uid: second.uid },
      prism: 'water+water',
    });
    expect(unitOrFail(state, sprite.uid).attack).toBe(3);
  });
});
