import { describe, expect, it } from 'vitest';
import { viewFor } from '.';
import { act, give, heroTarget, lastEvents, put, setMana, startGame, unitOrFail } from './test/testkit';
import { HIDDEN } from './types';

describe('Glyphs', () => {
  it('spring on the opponent turn and stay hidden from them', () => {
    let state = startGame();
    setMana(state, 0, 5);
    const snare = give(state, 0, 'test-snare');
    state = act(state, { type: 'setGlyph', uid: snare.uid });
    expect(state.players[0].glyphs).toHaveLength(1);
    expect(viewFor(state, 1).players[0].glyphs[0]?.cardId).toBe(HIDDEN);
    state = act(state, { type: 'endTurn' });
    setMana(state, 1, 5);
    const golem = give(state, 1, 'test-wall');
    state = act(state, { type: 'playUnit', uid: golem.uid });
    expect(state.players[0].glyphs).toHaveLength(0);
    expect(state.players[1].board[0]?.health).toBe(2);
  });

  it('a counter-glyph cancels a whole fusion', () => {
    let state = startGame();
    setMana(state, 0, 5);
    state = act(state, { type: 'setGlyph', uid: give(state, 0, 'test-counter').uid });
    state = act(state, { type: 'endTurn' });
    setMana(state, 1, 10);
    const firstFlick = give(state, 1, 'test-flick');
    const secondFlick = give(state, 1, 'test-flick');
    state = act(state, {
      type: 'fuse',
      first: { uid: firstFlick.uid, target: heroTarget(0) },
      second: { uid: secondFlick.uid, target: heroTarget(0) },
    });
    expect(state.players[0].health).toBe(30);
    expect(state.players[1].mana).toBe(9);
    expect(lastEvents.some((event) => event.type === 'countered')).toBe(true);
  });

  it('an attack glyph that freezes the attacker cancels the attack', () => {
    let state = startGame();
    setMana(state, 0, 5);
    state = act(state, { type: 'setGlyph', uid: give(state, 0, 'test-pond').uid });
    state = act(state, { type: 'endTurn' });
    const attacker = put(state, 1, 'test-scout');
    state = act(state, { type: 'attack', attacker: attacker.uid, target: heroTarget(0) });
    expect(state.players[0].health).toBe(30);
    expect(unitOrFail(state, attacker.uid).frozen).toBe(true);
  });
});
