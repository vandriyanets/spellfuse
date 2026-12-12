import { describe, expect, it } from 'vitest';
import { viewFor } from '.';
import { act, give, H, lastEvents, put, setMana, startGame, unit } from './test/testkit';
import { HIDDEN } from './types';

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
