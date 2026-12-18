import { describe, expect, it } from 'vitest';
import { groupByTurn, summarize } from '../../battle/timeline/group';
import { db, freshGame, gameInProgress } from '../testGame';
import { buildHistory } from './build';
import { stageFor } from './stage';

const fresh = freshGame();
const game = gameInProgress();
const counter = () => {
  let id = 0;
  return () => ++id;
};

describe('buildHistory', () => {
  it('splits end-of-turn effects, the turn start and hides the opponent draw', () => {
    const before = { ...game, turn: 4, active: 0 as const };
    const history = buildHistory(
      db,
      {
        before: before,
        after: before,
        events: [
          { type: 'damage', target: { kind: 'hero', player: 1 }, amount: 1 },
          { type: 'turn', player: 1, turn: 5 },
          { type: 'draw', player: 1, cardId: 'fire-kettle-boil' },
        ],
      },
      { human: 0, nextId: counter() },
    );
    expect(history.map((entry) => [entry.kind, entry.turn, entry.player])).toEqual([
      ['dusk', 4, 0],
      ['turn', 5, 1],
    ]);
    expect(history[1]?.effects.map((effect) => effect.text)).toEqual(['Opponent drew a card']);
    expect(JSON.stringify(history)).not.toContain('kettle');
  });

  it('names a unit that fainted during the action', () => {
    const history = buildHistory(
      db,
      {
        before: game,
        after: game,
        events: [
          { type: 'cast', player: 0, cardId: 'fire-cinder-flick', overcharge: false },
          { type: 'damage', target: { kind: 'unit', uid: 99 }, amount: 2 },
          { type: 'death', player: 1, unit: 99, cardId: 'fire-kettle-boil' },
        ],
      },
      { human: 0, nextId: counter() },
    );
    expect(history[0]?.effects.map((effect) => effect.text)).toEqual([
      'Kettle Boil took 2 damage',
      'Kettle Boil fainted',
    ]);
    expect(history[0] && summarize(history[0])).toMatchObject({ dealt: 2, theirDeaths: 1, ownDeaths: 0 });
  });
});

describe('stageFor and groupByTurn', () => {
  const history = buildHistory(
    db,
    {
      before: game,
      after: game,
      events: [
        { type: 'turn', player: 0, turn: 3 },
        { type: 'play', player: 0, cardId: 'fire-kettle-boil', uid: 50 },
        { type: 'cast', player: 0, cardId: 'fire-cinder-flick', overcharge: false },
        { type: 'turn', player: 1, turn: 4 },
        { type: 'play', player: 1, cardId: 'fire-kettle-boil', uid: 51 },
      ],
    },
    { human: 0, nextId: counter() },
  );

  it('spotlights turn changes, your spells and every opponent card', () => {
    const stage = stageFor(history, { human: 0, pacing: 'normal', nextId: counter() }, null);
    expect(stage.map((x) => `${x.type}:${x.entry.kind}:${x.entry.player}`)).toEqual([
      'turn:turn:0',
      'card:cast:0',
      'turn:turn:1',
      'card:play:1',
    ]);
  });

  it('groups moves under their turn', () => {
    const groups = groupByTurn(history);
    expect(
      groups.map((group) => [group.turn, group.player, group.entries.map((entry) => entry.kind)]),
    ).toEqual([
      [3, 0, ['play', 'cast']],
      [4, 1, ['play']],
    ]);
  });
});

describe('mulligan', () => {
  it('leaves the mulligan redraws out of the history', () => {
    const history = buildHistory(
      db,
      {
        before: fresh,
        after: fresh,
        events: [
          { type: 'mulligan', player: 0, count: 1 },
          { type: 'draw', player: 0, cardId: 'fire-kettle-boil' },
          { type: 'turn', player: 0, turn: 1 },
          { type: 'draw', player: 0, cardId: 'fire-cinder-flick' },
        ],
      },
      { human: 0, nextId: counter() },
    );
    expect(history.map((entry) => [entry.kind, entry.effects.map((effect) => effect.text)])).toEqual([
      ['turn', ['You drew Cinder Flick']],
    ]);
  });
});
