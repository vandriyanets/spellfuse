import { describe, expect, it } from 'vitest';
import { reactionKeyFor } from './queries/costs';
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
  unitTarget,
} from './test/testkit';

describe('Fusion Altar (two-step fusion)', () => {
  it('a cast charges the Altar; the next spell fuses for 1 less and fires the Reaction', () => {
    let state = startGame();
    setMana(state, 0, 10);
    const enemy = put(state, 1, 'test-wall');
    const flick = give(state, 0, 'test-flick'); // fire, 1
    const boil = give(state, 0, 'test-boil'); // fire, 2
    state = act(state, { type: 'castSpell', uid: flick.uid, target: heroTarget(1) });
    expect(state.players[0].altar).toEqual({ cardId: 'test-flick', element: 'fire' });
    expect(state.players[0].mana).toBe(9);
    state = act(state, { type: 'castSpell', uid: boil.uid, target: unitTarget(enemy), fuse: true });
    expect(state.players[0].mana).toBe(8); // 1 + 2 - 1 in total
    expect(lastEvents).toContainEqual(emitted('fusion', { first: 'test-flick', second: 'test-boil' }));
    expect(lastEvents).toContainEqual(emitted('reaction', { reaction: 'blaze' }));
    expect(state.players[1].health).toBe(30 - 2 - 3); // Flick 2, then Blaze 3
    expect(state.players[0].fusionsThisTurn).toBe(1);
    expect(state.players[0].stats.fusions).toBe(1);
    expect(state.players[0].altar).toBeNull();
  });

  it('fusing is optional, once per turn, and needs a charged Altar', () => {
    let state = startGame();
    setMana(state, 0, 10);
    const charger = give(state, 0, 'test-glimmer');
    const plain = give(state, 0, 'test-glimmer');
    const fuser = give(state, 0, 'test-glimmer');
    const flick = give(state, 0, 'test-flick');
    expect(tryAct(state, { type: 'castSpell', uid: charger.uid, fuse: true }).error?.code).toBe('altarEmpty');
    state = act(state, { type: 'castSpell', uid: charger.uid });
    state = act(state, { type: 'castSpell', uid: plain.uid }); // a plain cast: no fusion, it takes the Altar
    expect(state.players[0].fusionsThisTurn).toBe(0);
    expect(state.players[0].altar).toEqual({ cardId: 'test-glimmer', element: 'arcane' });
    expect(tryAct(state, { type: 'castSpell', uid: fuser.uid, fuse: true }).error?.code).toBe('choosePrism');
    state = act(state, { type: 'castSpell', uid: fuser.uid, fuse: true, prism: 'water+water' });
    expect(lastEvents).toContainEqual(emitted('reaction', { reaction: 'tide' }));
    state = act(state, { type: 'castSpell', uid: flick.uid, target: heroTarget(1) });
    expect(state.players[0].altar).toBeNull(); // nothing charges once you've fused this turn
    const secondFusion = tryAct(state, {
      type: 'castSpell',
      uid: give(state, 0, 'test-flick').uid,
      fuse: true,
    });
    expect(secondFusion.error?.code).toBe('alreadyFused');
  });

  it('Arcane on the Altar takes the partner element', () => {
    let state = startGame();
    setMana(state, 0, 10);
    const glimmer = give(state, 0, 'test-glimmer');
    const study = give(state, 0, 'test-study');
    state = act(state, { type: 'castSpell', uid: glimmer.uid });
    state = act(state, { type: 'castSpell', uid: study.uid, fuse: true });
    expect(state.players[0].mana).toBe(10 - 1 - 2);
    expect(lastEvents).toContainEqual(emitted('reaction', { reaction: 'tide' }));
  });

  it('0-cost spells never charge it, and it cools down when the turn ends', () => {
    let state = startGame();
    setMana(state, 0, 10);
    state = act(state, { type: 'castSpell', uid: give(state, 0, 'token-spark').uid });
    expect(state.players[0].altar).toBeNull();
    state = act(state, { type: 'castSpell', uid: give(state, 0, 'test-flick').uid, target: heroTarget(1) });
    expect(state.players[0].altar).not.toBeNull();
    state = act(state, { type: 'endTurn' });
    expect(state.players[0].altar).toBeNull();
    state = act(state, { type: 'endTurn' });
    expect(state.players[0].fusionsThisTurn).toBe(0);
  });

  it('a countered cast does not charge it; a countered fusion is still spent', () => {
    let state = startGame();
    setMana(state, 0, 10);
    const setCounterGlyph = () =>
      state.players[1].glyphs.push({ uid: state.nextUid++, cardId: 'test-counter', setTurn: 0 });
    setCounterGlyph();
    state = act(state, { type: 'castSpell', uid: give(state, 0, 'test-flick').uid, target: heroTarget(1) });
    expect(lastEvents).toContainEqual(emitted('countered'));
    expect(state.players[0].altar).toBeNull();
    state = act(state, { type: 'castSpell', uid: give(state, 0, 'test-flick').uid, target: heroTarget(1) });
    expect(state.players[0].altar?.element).toBe('fire');
    setCounterGlyph();
    state = act(state, {
      type: 'castSpell',
      uid: give(state, 0, 'test-flick').uid,
      target: heroTarget(1),
      fuse: true,
    });
    expect(lastEvents).toContainEqual(emitted('countered'));
    expect(lastEvents).not.toContainEqual(emitted('reaction'));
    expect(state.players[0].fusionsThisTurn).toBe(1);
    expect(state.players[0].altar).toBeNull();
  });

  it('orders Harvest pairs like the content keys', () => {
    expect(reactionKeyFor('harvest', 'fire')).toBe('fire+harvest');
    expect(reactionKeyFor('silk', 'harvest')).toBe('silk+harvest');
    expect(reactionKeyFor('arcane', 'harvest')).toBe('harvest+harvest');
    expect(reactionKeyFor('nature', 'harvest')).toBe('nature+harvest');
  });
});
