import { describe, expect, it } from 'vitest';
import { deckProblems } from '../ai/deckbuilder';
import { cardBalance } from '../balance/score';
import { getDB } from './db';
import { CORE_ELEMENTS, type Effect, ELEMENTS } from './schema';
import { cardRulesText, effectsText } from './text';

const db = getDB();

describe('card database', () => {
  it('has 24 draftable cards per element with the planned rarity spread', () => {
    for (const el of ELEMENTS) {
      const cards = db.pool.filter((c) => c.element === el);
      expect(cards, el).toHaveLength(24);
      const count = (r: string) => cards.filter((c) => c.rarity === r).length;
      expect([count('common'), count('rare'), count('epic'), count('legendary')], el).toEqual([12, 7, 4, 1]);
    }
  });

  it('references only existing tokens and cards', () => {
    const refs: string[] = [db.rules.secondPlayerBonusCard];
    const collect = (effects: Effect[]) => {
      for (const e of effects) if (e.token && e.token !== 'trigger-card') refs.push(e.token);
    };
    for (const c of db.cards.values()) {
      collect(c.effects);
      collect(c.overcharge?.effects ?? []);
    }
    for (const h of db.heroList) collect(h.power.effects);
    for (const r of Object.values(db.elements.reactions)) collect(r.effects);
    for (const id of refs) expect(db.cards.has(id), id).toBe(true);
  });

  it('has a reaction for every element pair', () => {
    for (const a of CORE_ELEMENTS) {
      for (const b of CORE_ELEMENTS) {
        const [x, y] = CORE_ELEMENTS.indexOf(a) <= CORE_ELEMENTS.indexOf(b) ? [a, b] : [b, a];
        expect(db.elements.reactions[`${x}+${y}`], `${x}+${y}`).toBeTruthy();
      }
    }
  });

  it('names each image after its id', () => {
    for (const c of db.cards.values()) {
      const folder = c.token ? 'tokens' : 'cards';
      expect(c.art.image.replace(/\.(png|webp|jpe?g)$/, ''), c.id).toBe(`art/${folder}/${c.id}`);
    }
    for (const h of db.heroList)
      expect(h.art.image.replace(/\.(png|webp|jpe?g)$/, '')).toBe(`art/heroes/${h.id}`);
  });

  it('generates rules text without missing translations', () => {
    for (const c of db.cards.values()) {
      const text = cardRulesText(db, c).join(' ');
      expect(text, c.id).not.toMatch(/\{\{|\b(do|target|kw|trigger|glyph)\.[a-z]/);
      if (c.type !== 'unit' || c.effects.length || c.keywords?.length)
        expect(text.length, c.id).toBeGreaterThan(3);
    }
    for (const r of Object.values(db.elements.reactions))
      expect(effectsText(db, r.effects)).not.toMatch(/\{\{|do\./);
  });

  it('keeps every card within the point budget (or documents why not)', () => {
    const off = db.pool.map((c) => cardBalance(db, c)).filter((b) => !b.ok);
    expect(off.map((b) => `${b.id} ${b.delta}`)).toEqual([]);
  });

  it('ships legal starter decks', () => {
    expect(db.decks).toHaveLength(6);
    for (const d of db.decks) expect(deckProblems(db, d.hero, d.secondary, d.cards), d.name).toEqual([]);
  });
});
