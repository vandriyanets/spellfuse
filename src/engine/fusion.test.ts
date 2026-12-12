import { describe, expect, it } from 'vitest';
import { act, give, H, lastEvents, put, setMana, startGame, tryAct, U, unit } from './test/testkit';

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
