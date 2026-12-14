import { describe, expect, it } from 'vitest';
import { pickCandidates, reactionKeyFor } from '.';
import { act, db, give, put, setMana, startGame, tryAct, U, unit } from './test/testkit';

/** Silk: Cocoon (a Spiderling takes a fallen unit's place), Web (freezes what it hits), frozen payoffs. */
describe('Silk', () => {
  it('a Cocoon leaves a 1/1 Web Spiderling in the fallen unit’s place', () => {
    const s = startGame({ hero0: 'hero-silk' });
    put(s, 1, 'test-filler');
    const lurker = put(s, 1, 'silk-hollow-lurker');
    put(s, 1, 'test-filler');
    give(s, 0, 'test-boil');
    setMana(s, 0, 5);
    const next = act(s, { type: 'castSpell', uid: s.players[0].hand.at(-1)!.uid, target: U(lurker) });
    const board = next.players[1].board;
    expect(board.map((u) => u.cardId)).toEqual(['test-filler', 'token-spiderling', 'test-filler']);
    const spider = board[1]!;
    expect(spider.owner).toBe(1);
    expect([spider.attack, spider.health]).toEqual([1, 1]);
    expect(spider.keywords).toEqual(['web']);
  });

  it('a Cocoon resolves before the unit’s own Farewell', () => {
    const s = startGame();
    const brood = put(s, 1, 'silk-brooding-spider', { keywords: ['cocoon'], health: 1 });
    give(s, 0, 'test-boil');
    setMana(s, 0, 5);
    const next = act(s, { type: 'castSpell', uid: s.players[0].hand.at(-1)!.uid, target: U(brood) });
    // 1 from the Cocoon, then 3 from Brooding Spider's Farewell.
    expect(next.players[1].board.map((u) => u.cardId)).toEqual(Array(4).fill('token-spiderling'));
  });

  it('Web freezes the unit it damages, attacking or defending', () => {
    const s = startGame();
    const warden = put(s, 1, 'silk-web-warden');
    const wall = put(s, 0, 'test-wall');
    const next = act(s, { type: 'attack', attacker: wall.uid, target: U(warden) });
    expect(unit(next, wall.uid)!.frozen).toBe(true);

    const t = startGame();
    const orb = put(t, 0, 'silk-moonlit-orbweaver');
    const target = put(t, 1, 'test-wall');
    const after = act(t, { type: 'attack', attacker: orb.uid, target: U(target) });
    expect(unit(after, target.uid)!.frozen).toBe(true);
  });

  it('Web does nothing through a Barrier (no damage dealt)', () => {
    const s = startGame();
    const beetle = put(s, 1, 'test-beetle');
    const sentry = put(s, 0, 'silk-webling-sentry');
    const next = act(s, { type: 'attack', attacker: sentry.uid, target: U(beetle) });
    expect(unit(next, beetle.uid)!.frozen).toBe(false);
  });

  it('the hero power gives Cocoon only to units without one, Spiderlings included', () => {
    const s = startGame({ hero0: 'hero-silk' });
    setMana(s, 0, 4);
    const plain = put(s, 0, 'test-filler');
    const wrapped = put(s, 0, 'test-filler', { keywords: ['cocoon'] });
    const spider = put(s, 0, 'token-spiderling');
    const power = db.heroes.get('hero-silk')!.power.effects[0]!;
    const cands = pickCandidates(db, s, 0, 'friendly-unit', { kind: 'power', filter: power.filter });
    expect(cands).toEqual([U(plain), U(spider)]);
    expect(tryAct(s, { type: 'heroPower', target: U(wrapped) }).error).toBeTruthy();
    const next = act(s, { type: 'heroPower', target: U(spider) });
    expect(unit(next, spider.uid)!.keywords).toEqual(['web', 'cocoon']);
  });

  it('frozen payoffs: a condition on frozen enemies and a frozen-only target', () => {
    const s = startGame({ hero0: 'hero-silk' });
    setMana(s, 0, 10);
    const foe = put(s, 1, 'test-wall');
    const card = give(s, 0, 'silk-silkworm-apprentice');
    const hand = s.players[0].hand.length;
    let next = act(s, { type: 'playUnit', uid: card.uid });
    expect(next.players[0].hand).toHaveLength(hand - 1); // nothing frozen: no card

    foe.frozen = true; // `s` is unchanged by act(): the same card, now with a frozen enemy
    next = act(s, { type: 'playUnit', uid: card.uid });
    expect(next.players[0].hand).toHaveLength(hand); // drew one

    const feast = give(s, 0, 'silk-midnight-feast');
    const thaw = put(s, 1, 'test-wall');
    const spec = db.cards.get('silk-midnight-feast')!.effects[0]!;
    expect(pickCandidates(db, s, 0, 'enemy-unit', { kind: 'spell', filter: spec.filter })).toEqual([U(foe)]);
    expect(tryAct(s, { type: 'castSpell', uid: feast.uid, target: U(thaw) }).error).toBeTruthy();
    next = act(s, { type: 'castSpell', uid: feast.uid, target: U(foe) });
    expect(unit(next, foe.uid)).toBeUndefined();
  });

  it('infusing Silk gives Cocoon, and Silk reacts with every element', () => {
    expect(db.elements.elements.silk.infusion.keywords).toEqual(['cocoon']);
    for (const el of ['fire', 'water', 'earth', 'air', 'nature', 'silk', 'arcane'] as const)
      expect(db.elements.reactions[reactionKeyFor(el, 'silk')], el).toBeTruthy();
  });
});
