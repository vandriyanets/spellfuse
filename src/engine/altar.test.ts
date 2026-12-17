import { describe, expect, it } from 'vitest';
import { reactionKeyFor } from './queries/costs';
import { act, give, H, lastEvents, put, setMana, startGame, tryAct, U } from './test/testkit';

describe('Fusion Altar (two-step fusion)', () => {
  it('a cast charges the Altar; the next spell fuses for 1 less and fires the Reaction', () => {
    let s = startGame();
    setMana(s, 0, 10);
    const enemy = put(s, 1, 'test-wall');
    const a = give(s, 0, 'test-flick'); // fire, 1
    const b = give(s, 0, 'test-boil'); // fire, 2
    s = act(s, { type: 'castSpell', uid: a.uid, target: H(1) });
    expect(s.players[0].altar).toEqual({ cardId: 'test-flick', element: 'fire' });
    expect(s.players[0].mana).toBe(9);
    s = act(s, { type: 'castSpell', uid: b.uid, target: U(enemy), fuse: true });
    expect(s.players[0].mana).toBe(8); // 1 + 2 - 1 in total
    expect(lastEvents.some((e) => e.t === 'fusion' && e.a === 'test-flick' && e.b === 'test-boil')).toBe(
      true,
    );
    expect(lastEvents.some((e) => e.t === 'reaction' && e.reaction === 'blaze')).toBe(true);
    expect(s.players[1].health).toBe(30 - 2 - 3); // Flick 2, then Blaze 3
    expect(s.players[0].fusionsThisTurn).toBe(1);
    expect(s.players[0].stats.fusions).toBe(1);
    expect(s.players[0].altar).toBeNull();
  });

  it('fusing is optional, once per turn, and needs a charged Altar', () => {
    let s = startGame();
    setMana(s, 0, 10);
    const [a, b, c, d] = ['test-glimmer', 'test-glimmer', 'test-glimmer', 'test-flick'].map((id) =>
      give(s, 0, id),
    );
    expect(tryAct(s, { type: 'castSpell', uid: a!.uid, fuse: true }).error).toMatch(/Altar/);
    s = act(s, { type: 'castSpell', uid: a!.uid });
    s = act(s, { type: 'castSpell', uid: b!.uid }); // a plain cast: no fusion, it takes the Altar
    expect(s.players[0].fusionsThisTurn).toBe(0);
    expect(s.players[0].altar).toEqual({ cardId: 'test-glimmer', element: 'arcane' });
    expect(tryAct(s, { type: 'castSpell', uid: c!.uid, fuse: true }).error).toMatch(/Prism/);
    s = act(s, { type: 'castSpell', uid: c!.uid, fuse: true, prism: 'water+water' });
    expect(lastEvents.some((e) => e.t === 'reaction' && e.reaction === 'tide')).toBe(true);
    s = act(s, { type: 'castSpell', uid: d!.uid, target: H(1) });
    expect(s.players[0].altar).toBeNull(); // nothing charges once you've fused this turn
    expect(tryAct(s, { type: 'castSpell', uid: give(s, 0, 'test-flick').uid, fuse: true }).error).toMatch(
      /already/,
    );
  });

  it('Arcane on the Altar takes the partner element', () => {
    let s = startGame();
    setMana(s, 0, 10);
    const a = give(s, 0, 'test-glimmer');
    const b = give(s, 0, 'test-study');
    s = act(s, { type: 'castSpell', uid: a.uid });
    s = act(s, { type: 'castSpell', uid: b.uid, fuse: true });
    expect(s.players[0].mana).toBe(10 - 1 - 2);
    expect(lastEvents.some((e) => e.t === 'reaction' && e.reaction === 'tide')).toBe(true);
  });

  it('0-cost spells never charge it, and it cools down when the turn ends', () => {
    let s = startGame();
    setMana(s, 0, 10);
    s = act(s, { type: 'castSpell', uid: give(s, 0, 'token-spark').uid });
    expect(s.players[0].altar).toBeNull();
    s = act(s, { type: 'castSpell', uid: give(s, 0, 'test-flick').uid, target: H(1) });
    expect(s.players[0].altar).not.toBeNull();
    s = act(s, { type: 'endTurn' });
    expect(s.players[0].altar).toBeNull();
    s = act(s, { type: 'endTurn' });
    expect(s.players[0].fusionsThisTurn).toBe(0);
  });

  it('a countered cast does not charge it; a countered fusion is still spent', () => {
    let s = startGame();
    setMana(s, 0, 10);
    const counter = () => s.players[1].glyphs.push({ uid: s.nextUid++, cardId: 'test-counter', setTurn: 0 });
    counter();
    s = act(s, { type: 'castSpell', uid: give(s, 0, 'test-flick').uid, target: H(1) });
    expect(lastEvents.some((e) => e.t === 'countered')).toBe(true);
    expect(s.players[0].altar).toBeNull();
    s = act(s, { type: 'castSpell', uid: give(s, 0, 'test-flick').uid, target: H(1) });
    expect(s.players[0].altar?.element).toBe('fire');
    counter();
    s = act(s, { type: 'castSpell', uid: give(s, 0, 'test-flick').uid, target: H(1), fuse: true });
    expect(lastEvents.some((e) => e.t === 'countered')).toBe(true);
    expect(lastEvents.some((e) => e.t === 'reaction')).toBe(false);
    expect(s.players[0].fusionsThisTurn).toBe(1);
    expect(s.players[0].altar).toBeNull();
  });

  it('orders Harvest pairs like the content keys', () => {
    expect(reactionKeyFor('harvest', 'fire')).toBe('fire+harvest');
    expect(reactionKeyFor('silk', 'harvest')).toBe('silk+harvest');
    expect(reactionKeyFor('arcane', 'harvest')).toBe('harvest+harvest');
    expect(reactionKeyFor('nature', 'harvest')).toBe('nature+harvest');
  });
});
