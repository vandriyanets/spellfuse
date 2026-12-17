import { describe, expect, it } from 'vitest';
import { getDB } from '../../content/db';
import { newGame } from '../../engine';
import { presentEvents } from './presentEvents';

const db = getDB();
const deck = db.decks[0]!;
const fresh = newGame(db, {
  seed: 1,
  firstPlayer: 0,
  players: [
    { heroId: deck.hero, secondary: deck.secondary, deck: deck.cards },
    { heroId: deck.hero, secondary: deck.secondary, deck: deck.cards },
  ],
});
/** A game in progress (history ignores the mulligan phase). */
const game = { ...fresh, phase: 'main' as const };

describe('presentEvents', () => {
  it('adds one season splash per action, for the season the wheel ended on', () => {
    let id = 0;
    const p = presentEvents(
      db,
      game,
      game,
      [
        { t: 'power', player: 0, heroId: 'hero-harvest' },
        { t: 'season', player: 0, season: 'summer' },
        { t: 'season', player: 0, season: 'autumn' },
      ],
      0,
      () => ++id,
    );
    expect(p.stage.map((x) => [x.type, x.season, x.entry.kind])).toEqual([
      ['card', undefined, 'power'],
      ['season', 'autumn', 'power'],
    ]);
    expect(p.history[0]!.effects.map((f) => f.text)).toEqual(['Summer began', 'Autumn began']);
  });

  it('turns engine events into floaters, history, a stage spotlight and a lunge', () => {
    let id = 0;
    const p = presentEvents(
      db,
      game,
      game,
      [
        { t: 'attack', player: 0, attacker: 7, target: { kind: 'hero', player: 1 } },
        { t: 'damage', target: { kind: 'hero', player: 1 }, amount: 3 },
        { t: 'heal', target: { kind: 'hero', player: 0 }, amount: 2 },
        { t: 'fusion', player: 0, a: 'fire-cinder-flick', b: 'fire-kettle-boil', reaction: 'blaze' },
      ],
      0,
      () => ++id,
    );
    expect(p.lunge).toBe(7);
    expect(p.floaters.map((f) => [f.text, f.kind])).toEqual([
      ['-3', 'damage'],
      ['+2', 'heal'],
    ]);
    // The fusion is shown on stage (with its reaction), not as a banner.
    expect(p.banner).toBeNull();
    expect(p.history.map((e) => [e.kind, e.cards, e.effects.map((f) => f.text)])).toEqual([
      ['attack', [], ['The enemy hero took 3 damage', 'Your hero healed 2']],
      ['fusion', ['fire-cinder-flick', 'fire-kettle-boil'], []],
    ]);
    expect(p.history[1]?.reaction).toBe('Blaze');
    expect(p.stage.map((x) => [x.type, x.entry.kind])).toEqual([['card', 'fusion']]);
    const ids = [...p.floaters, ...p.history, ...p.stage, ...p.history.flatMap((e) => e.effects)].map(
      (x) => x.id,
    );
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('stamps a counter onto the spotlighted card instead of a banner', () => {
    let id = 0;
    const p = presentEvents(
      db,
      game,
      game,
      [
        { t: 'cast', player: 1, cardId: 'fire-cinder-flick', overcharge: false },
        { t: 'countered', player: 1, cardId: 'fire-cinder-flick' },
      ],
      0,
      () => ++id,
    );
    expect(p.banner).toBeNull();
    expect(p.stage[0]?.stamp).toBe('Countered!');
  });

  it('lunges a hero who swings a weapon and records the weapon as the attacker', () => {
    let id = 0;
    const armed = {
      ...game,
      players: [
        {
          ...game.players[0],
          weapon: { cardId: 'nature-briar-dagger', attack: 2, durability: 1, keywords: [] },
        },
        game.players[1],
      ] as typeof game.players,
    };
    const p = presentEvents(
      db,
      armed,
      game,
      [
        { t: 'heroAttack', player: 0, target: { kind: 'hero', player: 1 } },
        { t: 'damage', target: { kind: 'hero', player: 1 }, amount: 2 },
        { t: 'weaponBreak', player: 0, cardId: 'nature-briar-dagger' },
      ],
      0,
      () => ++id,
    );
    expect(p.heroLunge).toBe(0);
    expect(p.lunge).toBeNull();
    expect(p.history[0]).toMatchObject({ kind: 'attack', cards: ['nature-briar-dagger'] });
    expect(p.history[0]!.effects.map((e) => e.kind)).toEqual(['damage', 'weapon']);
    expect(p.floaters.map((f) => f.kind)).toEqual(['damage', 'status']);
  });

  it('produces nothing for quiet events', () => {
    const p = presentEvents(db, game, game, [{ t: 'mulligan', player: 0, count: 1 }], 0, () => 1);
    expect(p).toEqual({ floaters: [], history: [], stage: [], banner: null, lunge: null, heroLunge: null });
  });
});
