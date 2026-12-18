import { describe, expect, it } from 'vitest';
import { presentEvents } from './presentEvents';
import { db, gameInProgress } from './testGame';

const game = gameInProgress();

describe('presentEvents', () => {
  it('adds one season splash per action, for the season the wheel ended on', () => {
    let id = 0;
    const presented = presentEvents(
      db,
      {
        before: game,
        after: game,
        events: [
          { type: 'power', player: 0, heroId: 'hero-harvest' },
          { type: 'season', player: 0, season: 'summer' },
          { type: 'season', player: 0, season: 'autumn' },
        ],
      },
      { human: 0, nextId: () => ++id, pacing: 'normal' },
    );
    expect(presented.stage.map((item) => [item.type, item.season, item.entry.kind])).toEqual([
      ['card', undefined, 'power'],
      ['season', 'autumn', 'power'],
    ]);
    expect(presented.history[0]?.effects.map((effect) => effect.text)).toEqual([
      'Summer began',
      'Autumn began',
    ]);
  });

  it('turns engine events into floaters, history, a stage spotlight and a lunge', () => {
    let id = 0;
    const presented = presentEvents(
      db,
      {
        before: game,
        after: game,
        events: [
          { type: 'attack', player: 0, attacker: 7, target: { kind: 'hero', player: 1 } },
          { type: 'damage', target: { kind: 'hero', player: 1 }, amount: 3 },
          { type: 'heal', target: { kind: 'hero', player: 0 }, amount: 2 },
          {
            type: 'fusion',
            player: 0,
            first: 'fire-cinder-flick',
            second: 'fire-kettle-boil',
            reaction: 'blaze',
          },
        ],
      },
      { human: 0, nextId: () => ++id, pacing: 'normal' },
    );
    expect(presented.lunge).toBe(7);
    expect(presented.floaters.map((floater) => [floater.text, floater.kind])).toEqual([
      ['-3', 'damage'],
      ['+2', 'heal'],
    ]);
    // The fusion is shown on stage (with its reaction), not as a banner.
    expect(presented.banner).toBeNull();
    expect(
      presented.history.map((entry) => [entry.kind, entry.cards, entry.effects.map((effect) => effect.text)]),
    ).toEqual([
      ['attack', [], ['The enemy hero took 3 damage', 'Your hero healed 2']],
      ['fusion', ['fire-cinder-flick', 'fire-kettle-boil'], []],
    ]);
    expect(presented.history[1]?.reaction).toBe('Blaze');
    expect(presented.stage.map((item) => [item.type, item.entry.kind])).toEqual([['card', 'fusion']]);
    const ids = [
      ...presented.floaters,
      ...presented.history,
      ...presented.stage,
      ...presented.history.flatMap((entry) => entry.effects),
    ].map((x) => x.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('stamps a counter onto the spotlighted card instead of a banner', () => {
    let id = 0;
    const presented = presentEvents(
      db,
      {
        before: game,
        after: game,
        events: [
          { type: 'cast', player: 1, cardId: 'fire-cinder-flick', overcharge: false },
          { type: 'countered', player: 1, cardId: 'fire-cinder-flick' },
        ],
      },
      { human: 0, nextId: () => ++id, pacing: 'normal' },
    );
    expect(presented.banner).toBeNull();
    expect(presented.stage[0]?.stamp).toBe('Countered!');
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
    const presented = presentEvents(
      db,
      {
        before: armed,
        after: game,
        events: [
          { type: 'heroAttack', player: 0, target: { kind: 'hero', player: 1 } },
          { type: 'damage', target: { kind: 'hero', player: 1 }, amount: 2 },
          { type: 'weaponBreak', player: 0, cardId: 'nature-briar-dagger' },
        ],
      },
      { human: 0, nextId: () => ++id, pacing: 'normal' },
    );
    expect(presented.heroLunge).toBe(0);
    expect(presented.lunge).toBeNull();
    expect(presented.history[0]).toMatchObject({ kind: 'attack', cards: ['nature-briar-dagger'] });
    expect(presented.history[0]?.effects.map((effect) => effect.kind)).toEqual(['damage', 'weapon']);
    expect(presented.floaters.map((floater) => floater.kind)).toEqual(['damage', 'status']);
  });

  it('produces nothing for quiet events', () => {
    const presented = presentEvents(
      db,
      { before: game, after: game, events: [{ type: 'mulligan', player: 0, count: 1 }] },
      { human: 0, nextId: () => 1, pacing: 'normal' },
    );
    expect(presented).toEqual({
      floaters: [],
      history: [],
      stage: [],
      banner: null,
      lunge: null,
      heroLunge: null,
    });
  });
});
