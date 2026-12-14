import { describe, expect, it } from 'vitest';
import { getDB } from '../../../content/db';
import { newGame } from '../../../engine';
import { groupByTurn, summarize } from '../../battle/timeline/group';
import { buildHistory } from './build';
import { stageFor } from './stage';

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
const counter = () => {
  let id = 0;
  return () => ++id;
};

describe('buildHistory', () => {
  it('splits end-of-turn effects, the turn start and hides the opponent draw', () => {
    const before = { ...game, turn: 4, active: 0 as const };
    const h = buildHistory(
      db,
      before,
      before,
      [
        { t: 'damage', target: { kind: 'hero', player: 1 }, amount: 1 },
        { t: 'turn', player: 1, turn: 5 },
        { t: 'draw', player: 1, cardId: 'fire-kettle-boil' },
      ],
      0,
      counter(),
    );
    expect(h.map((e) => [e.kind, e.turn, e.player])).toEqual([
      ['dusk', 4, 0],
      ['turn', 5, 1],
    ]);
    expect(h[1]?.effects.map((f) => f.text)).toEqual(['Opponent drew a card']);
    expect(JSON.stringify(h)).not.toContain('kettle');
  });

  it('names a unit that fainted during the action', () => {
    const h = buildHistory(
      db,
      game,
      game,
      [
        { t: 'cast', player: 0, cardId: 'fire-cinder-flick', overcharge: false },
        { t: 'damage', target: { kind: 'unit', uid: 99 }, amount: 2 },
        { t: 'death', player: 1, unit: 99, cardId: 'fire-kettle-boil' },
      ],
      0,
      counter(),
    );
    expect(h[0]?.effects.map((f) => f.text)).toEqual(['Kettle Boil took 2 damage', 'Kettle Boil fainted']);
    expect(summarize(h[0]!)).toMatchObject({ dealt: 2, theirDeaths: 1, ownDeaths: 0 });
  });
});

describe('stageFor and groupByTurn', () => {
  const h = buildHistory(
    db,
    game,
    game,
    [
      { t: 'turn', player: 0, turn: 3 },
      { t: 'play', player: 0, cardId: 'fire-kettle-boil', uid: 50 },
      { t: 'cast', player: 0, cardId: 'fire-cinder-flick', overcharge: false },
      { t: 'turn', player: 1, turn: 4 },
      { t: 'play', player: 1, cardId: 'fire-kettle-boil', uid: 51 },
    ],
    0,
    counter(),
  );

  it('spotlights turn changes, your spells and every opponent card', () => {
    const stage = stageFor(h, 0, 'normal', null, counter());
    expect(stage.map((x) => `${x.type}:${x.entry.kind}:${x.entry.player}`)).toEqual([
      'turn:turn:0',
      'card:cast:0',
      'turn:turn:1',
      'card:play:1',
    ]);
  });

  it('groups moves under their turn', () => {
    const groups = groupByTurn(h);
    expect(groups.map((g) => [g.turn, g.player, g.entries.map((e) => e.kind)])).toEqual([
      [3, 0, ['play', 'cast']],
      [4, 1, ['play']],
    ]);
  });
});

describe('mulligan', () => {
  it('leaves the mulligan redraws out of the history', () => {
    const h = buildHistory(
      db,
      fresh,
      fresh,
      [
        { t: 'mulligan', player: 0, count: 1 },
        { t: 'draw', player: 0, cardId: 'fire-kettle-boil' },
        { t: 'turn', player: 0, turn: 1 },
        { t: 'draw', player: 0, cardId: 'fire-cinder-flick' },
      ],
      0,
      counter(),
    );
    expect(h.map((e) => [e.kind, e.effects.map((f) => f.text)])).toEqual([
      ['turn', ['You drew Cinder Flick']],
    ]);
  });
});
