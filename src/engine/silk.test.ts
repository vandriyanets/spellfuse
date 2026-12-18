import { describe, expect, it } from 'vitest';
import { pickCandidates, reactionKeyFor } from '.';
import {
  act,
  boardUnitAt,
  db,
  give,
  handCard,
  put,
  setMana,
  startGame,
  tryAct,
  unit,
  unitOrFail,
  unitTarget,
} from './test/testkit';

/** Silk: Cocoon (a Spiderling takes a fallen unit's place), Web (freezes what it hits), frozen payoffs. */
describe('Silk', () => {
  it('a Cocoon leaves a 1/1 Web Spiderling in the fallen unit’s place', () => {
    const state = startGame({ hero0: 'hero-silk' });
    put(state, 1, 'test-filler');
    const lurker = put(state, 1, 'silk-hollow-lurker');
    put(state, 1, 'test-filler');
    give(state, 0, 'test-boil');
    setMana(state, 0, 5);
    const next = act(state, {
      type: 'castSpell',
      uid: handCard(state, 0, -1).uid,
      target: unitTarget(lurker),
    });
    const board = next.players[1].board;
    expect(board.map((boardUnit) => boardUnit.cardId)).toEqual([
      'test-filler',
      'token-spiderling',
      'test-filler',
    ]);
    const spider = boardUnitAt(next, 1, 1);
    expect(spider.owner).toBe(1);
    expect([spider.attack, spider.health]).toEqual([1, 1]);
    expect(spider.keywords).toEqual(['web']);
  });

  it('a Cocoon resolves before the unit’s own Farewell', () => {
    const state = startGame();
    const brood = put(state, 1, 'silk-brooding-spider', { keywords: ['cocoon'], health: 1 });
    give(state, 0, 'test-boil');
    setMana(state, 0, 5);
    const next = act(state, {
      type: 'castSpell',
      uid: handCard(state, 0, -1).uid,
      target: unitTarget(brood),
    });
    // 1 from the Cocoon, then 3 from Brooding Spider's Farewell.
    expect(next.players[1].board.map((boardUnit) => boardUnit.cardId)).toEqual(
      Array(4).fill('token-spiderling'),
    );
  });

  it('Web freezes the unit it damages, attacking or defending', () => {
    const state = startGame();
    const warden = put(state, 1, 'silk-web-warden');
    const wall = put(state, 0, 'test-wall');
    const next = act(state, { type: 'attack', attacker: wall.uid, target: unitTarget(warden) });
    expect(unitOrFail(next, wall.uid).frozen).toBe(true);

    const second = startGame();
    const orb = put(second, 0, 'silk-moonlit-orbweaver');
    const target = put(second, 1, 'test-wall');
    const after = act(second, { type: 'attack', attacker: orb.uid, target: unitTarget(target) });
    expect(unitOrFail(after, target.uid).frozen).toBe(true);
  });

  it('Web does nothing through a Barrier (no damage dealt)', () => {
    const state = startGame();
    const beetle = put(state, 1, 'test-beetle');
    const sentry = put(state, 0, 'silk-webling-sentry');
    const next = act(state, { type: 'attack', attacker: sentry.uid, target: unitTarget(beetle) });
    expect(unitOrFail(next, beetle.uid).frozen).toBe(false);
  });

  it('the hero power gives Cocoon only to units without one, Spiderlings included', () => {
    const state = startGame({ hero0: 'hero-silk' });
    setMana(state, 0, 4);
    const plain = put(state, 0, 'test-filler');
    const wrapped = put(state, 0, 'test-filler', { keywords: ['cocoon'] });
    const spider = put(state, 0, 'token-spiderling');
    const power = db.heroes.get('hero-silk')?.power.effects[0];
    const candidates = pickCandidates(db, state, 'friendly-unit', {
      pid: 0,
      kind: 'power',
      filter: power?.filter,
    });
    expect(candidates).toEqual([unitTarget(plain), unitTarget(spider)]);
    expect(tryAct(state, { type: 'heroPower', target: unitTarget(wrapped) }).error).toBeTruthy();
    const next = act(state, { type: 'heroPower', target: unitTarget(spider) });
    expect(unitOrFail(next, spider.uid).keywords).toEqual(['web', 'cocoon']);
  });

  it('frozen payoffs: a condition on frozen enemies and a frozen-only target', () => {
    const state = startGame({ hero0: 'hero-silk' });
    setMana(state, 0, 10);
    const foe = put(state, 1, 'test-wall');
    const card = give(state, 0, 'silk-silkworm-apprentice');
    const hand = state.players[0].hand.length;
    let next = act(state, { type: 'playUnit', uid: card.uid });
    expect(next.players[0].hand).toHaveLength(hand - 1); // nothing frozen: no card

    foe.frozen = true; // `state` is unchanged by act(): the same card, now with a frozen enemy
    next = act(state, { type: 'playUnit', uid: card.uid });
    expect(next.players[0].hand).toHaveLength(hand); // drew one

    const feast = give(state, 0, 'silk-midnight-feast');
    const thaw = put(state, 1, 'test-wall');
    const spec = db.cards.get('silk-midnight-feast')?.effects[0];
    expect(pickCandidates(db, state, 'enemy-unit', { pid: 0, kind: 'spell', filter: spec?.filter })).toEqual([
      unitTarget(foe),
    ]);
    expect(tryAct(state, { type: 'castSpell', uid: feast.uid, target: unitTarget(thaw) }).error).toBeTruthy();
    next = act(state, { type: 'castSpell', uid: feast.uid, target: unitTarget(foe) });
    expect(unit(next, foe.uid)).toBeUndefined();
  });

  it('infusing Silk gives Cocoon, and Silk reacts with every element', () => {
    expect(db.elements.elements.silk.infusion.keywords).toEqual(['cocoon']);
    for (const element of ['fire', 'water', 'earth', 'air', 'nature', 'silk', 'arcane'] as const) {
      expect(db.elements.reactions[reactionKeyFor(element, 'silk')], element).toBeTruthy();
    }
  });
});
