import { describe, expect, it } from 'vitest';
import { act, give, put, setMana, startGame, tryAct, U, unit } from './test/testkit';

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
