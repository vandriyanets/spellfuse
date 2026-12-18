import { describe, expect, it } from 'vitest';
import type { Difficulty } from '../ai';
import { draftDeck, draftOffer } from '../ai/draft';
import { cardOf, getDB } from '../content/db';
import type { DeckDef } from '../content/schema';
import { playerConfigOf } from '../engine';
import { hashSeed } from '../engine/rng';
import { alternatingPlayer, type GameConfig } from '../engine/types';
import { runGame } from './runGame';

const db = getDB();
const deckAt = (index: number): DeckDef => {
  const deck = db.decks[index % db.decks.length];
  if (!deck) {
    throw new Error('no starter decks');
  }
  return deck;
};
const versus = (first: DeckDef, second: DeckDef): GameConfig['players'] => [
  playerConfigOf(first),
  playerConfigOf(second),
];

describe('AI fuzz', () => {
  it('plays 300 seeded games to completion without illegal actions', () => {
    const difficulties: Difficulty[] = ['easy', 'normal'];
    for (let game = 0; game < 300; game++) {
      const result = runGame(
        db,
        {
          seed: hashSeed('fuzz', game),
          firstPlayer: alternatingPlayer(game),
          players: versus(deckAt(game), deckAt(game * 5 + 1)),
        },
        [
          { difficulty: difficulties[game % 2] ?? 'easy' },
          { difficulty: difficulties[(game >> 1) % 2] ?? 'easy' },
        ],
      );
      expect(result.illegal, `game ${game}`).toBe(0);
      expect(result.state.phase, `game ${game}`).toBe('over');
    }
  });

  it('Hard AI finishes games too', () => {
    const deckCount = db.decks.length;
    for (let game = 0; game < deckCount; game++) {
      const result = runGame(
        db,
        { seed: hashSeed('hard', game), players: versus(deckAt(game), deckAt(deckCount - 1 - game)) },
        [{ difficulty: 'hard', budgetMs: 40 }, { difficulty: 'normal' }],
      );
      expect(result.illegal).toBe(0);
      expect(result.state.phase).toBe('over');
    }
  });

  it('drafts legal 30-card decks with 3 options per pick', () => {
    for (let draft = 0; draft < 50; draft++) {
      const rng = { rng: hashSeed('draft', draft) };
      const offer = draftOffer(db, { main: 'fire', secondary: 'air' }, [], rng);
      expect(new Set(offer).size).toBe(3);
      const deck = draftDeck(db, { main: 'water', secondary: 'earth' }, rng);
      expect(deck).toHaveLength(30);
      for (const id of deck) {
        expect(['water', 'earth', 'arcane']).toContain(cardOf(db, id).element);
      }
      const legendaries = deck.filter((id) => cardOf(db, id).rarity === 'legendary');
      expect(legendaries.length).toBe(new Set(legendaries).size);
      const nature = draftDeck(db, { main: 'nature', secondary: 'fire' }, rng);
      for (const id of nature) {
        expect(['nature', 'fire', 'arcane']).toContain(cardOf(db, id).element);
      }
    }
  });

  it('the Nature mage equips weapons and attacks with them', () => {
    const natureDeck = db.decks.find((deck) => deck.hero === 'hero-nature');
    if (!natureDeck) {
      throw new Error('no Nature starter deck');
    }
    let swings = 0;
    for (let game = 0; game < 20; game++) {
      const foe = deckAt(game % (db.decks.length - 1));
      const result = runGame(db, { seed: hashSeed('weapons', game), players: versus(natureDeck, foe) }, [
        { difficulty: 'normal' },
        { difficulty: 'normal' },
      ]);
      expect(result.illegal).toBe(0);
      swings += result.state.players[0].stats.heroAttacks;
    }
    expect(swings).toBeGreaterThan(20);
  });
});
