import { describe, expect, it } from 'vitest';
import { deckProblems } from '../ai/deckbuilder';
import { cardBalance } from '../balance/score';
import { getDB } from './db';
import { CORE_ELEMENTS, type Effect, ELEMENTS } from './schema';
import { cardRulesText, effectsText } from './text';

const db = getDB();

describe('card database', () => {
  it('has the planned number of draftable cards and rarity spread per element', () => {
    // Nature and Harvest each belong to one mage, so they are half the size of the shared ones.
    const own = ['nature', 'harvest'];
    const planned = (el: string) => (own.includes(el) ? [5, 4, 2, 1] : [12, 7, 4, 1]);
    for (const el of ELEMENTS) {
      const cards = db.pool.filter((c) => c.element === el);
      const count = (r: string) => cards.filter((c) => c.rarity === r).length;
      expect([count('common'), count('rare'), count('epic'), count('legendary')], el).toEqual(planned(el));
    }
  });

  it('keeps Nature cards and weapons for the weapon-wielding Nature mage', () => {
    const wielders = db.heroList.filter((h) => h.wieldsWeapons).map((h) => h.element);
    expect(wielders).toEqual(['nature']);
    for (const c of db.pool.filter((x) => x.type === 'weapon')) expect(c.element, c.id).toBe('nature');
    for (const d of db.decks) expect(d.secondary, d.id).not.toBe('nature');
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
    for (const h of db.heroList)
      expect(h.power.art.image.replace(/\.(png|webp|jpe?g)$/, '')).toBe(
        `art/powers/${h.id.replace('hero-', 'power-')}`,
      );
  });

  it('has several title scenes, each with heroes from heroes.json', () => {
    expect(db.menu.length).toBeGreaterThanOrEqual(3);
    for (const m of db.menu) {
      expect(m.art.image.replace(/\.(png|webp|jpe?g)$/, '')).toBe(`art/menu/${m.id}`);
      for (const h of m.heroes) expect(db.heroes.has(h), `${m.id}: ${h}`).toBe(true);
    }
    // Every hero appears in at least one scene.
    for (const h of db.heroList)
      expect(
        db.menu.some((m) => m.heroes.includes(h.id)),
        h.id,
      ).toBe(true);
  });

  it('generates rules text without missing translations', () => {
    for (const c of db.cards.values()) {
      const text = cardRulesText(db, c).join(' ');
      expect(text, c.id).not.toMatch(/\{\{|\b(do|target|kw|trigger|glyph)\.[a-z]/);
      // Units and weapons show their stats as badges, so a vanilla one has no text.
      if ((c.type !== 'unit' && c.type !== 'weapon') || c.effects.length || c.keywords?.length)
        expect(text.length, c.id).toBeGreaterThan(3);
    }
    for (const r of Object.values(db.elements.reactions))
      expect(effectsText(db, r.effects)).not.toMatch(/\{\{|do\./);
  });

  it('keeps every card within the point budget (or documents why not)', () => {
    const off = db.pool.map((c) => cardBalance(db, c)).filter((b) => !b.ok);
    expect(off.map((b) => `${b.id} ${b.delta}`)).toEqual([]);
  });

  it('keeps Harvest and the Wheel of the Year for Hazel', () => {
    expect(db.heroList.filter((h) => h.keepsSeasons).map((h) => h.element)).toEqual(['harvest']);
    for (const d of db.decks) expect(d.secondary, d.id).not.toBe('harvest');
  });

  it('ships legal starter decks', () => {
    expect(db.decks).toHaveLength(10);
    for (const d of db.decks) expect(deckProblems(db, d.hero, d.secondary, d.cards), d.name).toEqual([]);
  });
});
