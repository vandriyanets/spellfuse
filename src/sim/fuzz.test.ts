import { describe, expect, it } from 'vitest';
import type { Difficulty } from '../ai';
import { draftDeck, draftOffer } from '../ai/draft';
import { getDB } from '../content/db';
import { hashSeed } from '../engine/rng';
import type { PlayerId } from '../engine/types';
import { runGame } from './runGame';

const db = getDB();

describe('AI fuzz', () => {
  it('plays 300 seeded games to completion without illegal actions', () => {
    const diffs: Difficulty[] = ['easy', 'normal'];
    for (let g = 0; g < 300; g++) {
      const n = db.decks.length;
      const a = db.decks[g % n]!;
      const b = db.decks[(g * 5 + 1) % n]!;
      const r = runGame(
        db,
        {
          seed: hashSeed('fuzz', g),
          firstPlayer: (g % 2) as PlayerId,
          players: [
            { heroId: a.hero, secondary: a.secondary, deck: a.cards },
            { heroId: b.hero, secondary: b.secondary, deck: b.cards },
          ],
        },
        [{ difficulty: diffs[g % 2]! }, { difficulty: diffs[(g >> 1) % 2]! }],
      );
      expect(r.illegal, `game ${g}`).toBe(0);
      expect(r.state.phase, `game ${g}`).toBe('over');
    }
  });

  it('Hard AI finishes games too', () => {
    const n = db.decks.length;
    for (let g = 0; g < n; g++) {
      const a = db.decks[g]!;
      const b = db.decks[n - 1 - g]!;
      const r = runGame(
        db,
        {
          seed: hashSeed('hard', g),
          players: [
            { heroId: a.hero, secondary: a.secondary, deck: a.cards },
            { heroId: b.hero, secondary: b.secondary, deck: b.cards },
          ],
        },
        [{ difficulty: 'hard', budgetMs: 40 }, { difficulty: 'normal' }],
      );
      expect(r.illegal).toBe(0);
      expect(r.state.phase).toBe('over');
    }
  });

  it('drafts legal 30-card decks with 3 options per pick', () => {
    for (let g = 0; g < 50; g++) {
      const rng = { rng: hashSeed('draft', g) };
      const offer = draftOffer(db, 'fire', 'air', [], rng);
      expect(new Set(offer).size).toBe(3);
      const deck = draftDeck(db, 'water', 'earth', rng);
      expect(deck).toHaveLength(30);
      for (const id of deck) expect(['water', 'earth', 'arcane']).toContain(db.cards.get(id)!.element);
      expect(deck.filter((id) => db.cards.get(id)!.rarity === 'legendary').length).toBe(
        new Set(deck.filter((id) => db.cards.get(id)!.rarity === 'legendary')).size,
      );
      const nature = draftDeck(db, 'nature', 'fire', rng);
      for (const id of nature) expect(['nature', 'fire', 'arcane']).toContain(db.cards.get(id)!.element);
    }
  });

  it('the Nature mage equips weapons and attacks with them', () => {
    const deck = db.decks.find((d) => d.hero === 'hero-nature')!;
    let swings = 0;
    for (let g = 0; g < 20; g++) {
      const foe = db.decks[g % (db.decks.length - 1)]!;
      const r = runGame(
        db,
        {
          seed: hashSeed('weapons', g),
          players: [
            { heroId: deck.hero, secondary: deck.secondary, deck: deck.cards },
            { heroId: foe.hero, secondary: foe.secondary, deck: foe.cards },
          ],
        },
        [{ difficulty: 'normal' }, { difficulty: 'normal' }],
      );
      expect(r.illegal).toBe(0);
      swings += r.state.players[0].stats.heroAttacks;
    }
    expect(swings).toBeGreaterThan(20);
  });
});
