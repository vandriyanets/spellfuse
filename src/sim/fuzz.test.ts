import { describe, expect, it } from 'vitest';
import type { Difficulty } from '../ai/ai';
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
      const a = db.decks[g % 6]!;
      const b = db.decks[(g * 5 + 1) % 6]!;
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
    for (let g = 0; g < 6; g++) {
      const a = db.decks[g]!;
      const b = db.decks[5 - g]!;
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
    }
  });
});
