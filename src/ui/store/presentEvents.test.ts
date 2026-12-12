import { describe, expect, it } from 'vitest';
import { getDB } from '../../content/db';
import { newGame } from '../../engine';
import { presentEvents } from './presentEvents';

const db = getDB();
const deck = db.decks[0]!;
const game = newGame(db, {
  seed: 1,
  firstPlayer: 0,
  players: [
    { heroId: deck.hero, secondary: deck.secondary, deck: deck.cards },
    { heroId: deck.hero, secondary: deck.secondary, deck: deck.cards },
  ],
});

describe('presentEvents', () => {
  it('turns engine events into floaters, log lines, a banner and a lunge', () => {
    let id = 0;
    const p = presentEvents(
      db,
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
    expect(p.banner?.title).toBe('Fusion! Blaze');
    expect(p.banner?.subtitle).toBe('Cinder Flick + Kettle Boil');
    expect(p.log.map((l) => l.text)).toEqual([
      'a unit attacked the enemy hero.',
      'You fused Cinder Flick + Kettle Boil.',
    ]);
    expect(new Set([...p.floaters, ...p.log].map((x) => x.id)).size).toBe(4);
  });

  it('produces nothing for quiet events', () => {
    const p = presentEvents(db, game, [{ t: 'mana', player: 0, amount: 1 }], 0, () => 1);
    expect(p).toEqual({ floaters: [], log: [], banner: null, lunge: null });
  });
});
