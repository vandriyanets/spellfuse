import { describe, expect, it } from 'vitest';
import { deckProblems } from '../ai/deckRules';
import { cardBalance } from '../balance/score';
import { reactionKeyFor } from '../engine/queries/costs';
import { getDB } from './db';
import { CORE_ELEMENTS, type Effect, ELEMENTS, TRIGGER_CARD } from './schema';
import { MAX_CARD_COST } from './schema/card';
import { cardRulesText, effectsText } from './text';

const db = getDB();
const withoutExtension = (image: string) => image.replace(/\.(png|webp|jpe?g)$/, '');

describe('card database', () => {
  it('has the planned number of draftable cards and rarity spread per element', () => {
    // Nature and Harvest each belong to one mage, so they are half the size of the shared ones.
    const ownElements = ['nature', 'harvest'];
    const planned = (element: string) => (ownElements.includes(element) ? [5, 4, 2, 1] : [12, 7, 4, 1]);
    for (const element of ELEMENTS) {
      const cards = db.pool.filter((card) => card.element === element);
      const count = (rarity: string) => cards.filter((card) => card.rarity === rarity).length;
      const spread = [count('common'), count('rare'), count('epic'), count('legendary')];
      expect(spread, element).toEqual(planned(element));
    }
  });

  it('caps card costs at the mana limit', () => {
    expect(MAX_CARD_COST).toBe(db.rules.maxMana);
  });

  it('keeps Nature cards and weapons for the weapon-wielding Nature mage', () => {
    const wielders = db.heroList.filter((hero) => hero.wieldsWeapons).map((hero) => hero.element);
    expect(wielders).toEqual(['nature']);
    for (const weapon of db.pool.filter((card) => card.type === 'weapon')) {
      expect(weapon.element, weapon.id).toBe('nature');
    }
    for (const deck of db.decks) {
      expect(deck.secondary, deck.id).not.toBe('nature');
    }
  });

  it('references only existing tokens and cards', () => {
    const references: string[] = [db.rules.secondPlayerBonusCard];
    const collect = (effects: Effect[]) => {
      for (const effect of effects) {
        if (effect.token && effect.token !== TRIGGER_CARD) {
          references.push(effect.token);
        }
      }
    };
    for (const card of db.cards.values()) {
      collect(card.effects);
      collect(card.overcharge?.effects ?? []);
    }
    for (const hero of db.heroList) {
      collect(hero.power.effects);
    }
    for (const reaction of Object.values(db.elements.reactions)) {
      collect(reaction.effects);
    }
    for (const id of references) {
      expect(db.cards.has(id), id).toBe(true);
    }
  });

  it('has a reaction for every element pair', () => {
    for (const first of CORE_ELEMENTS) {
      for (const second of CORE_ELEMENTS) {
        const key = reactionKeyFor(first, second);
        expect(db.elements.reactions[key], key).toBeTruthy();
      }
    }
  });

  it('names each image after its id', () => {
    for (const card of db.cards.values()) {
      const folder = card.token ? 'tokens' : 'cards';
      expect(withoutExtension(card.art.image), card.id).toBe(`art/${folder}/${card.id}`);
    }
    for (const hero of db.heroList) {
      expect(withoutExtension(hero.art.image)).toBe(`art/heroes/${hero.id}`);
      expect(withoutExtension(hero.power.art.image)).toBe(`art/powers/${hero.id.replace('hero-', 'power-')}`);
    }
  });

  it('has several title scenes, each with heroes from heroes.json', () => {
    expect(db.menu.length).toBeGreaterThanOrEqual(3);
    for (const scene of db.menu) {
      expect(withoutExtension(scene.art.image)).toBe(`art/menu/${scene.id}`);
      for (const heroId of scene.heroes) {
        expect(db.heroes.has(heroId), `${scene.id}: ${heroId}`).toBe(true);
      }
    }
    // Every hero appears in at least one scene.
    for (const hero of db.heroList) {
      expect(
        db.menu.some((scene) => scene.heroes.includes(hero.id)),
        hero.id,
      ).toBe(true);
    }
  });

  it('generates rules text without missing translations', () => {
    for (const card of db.cards.values()) {
      const text = cardRulesText(db, card).join(' ');
      expect(text, card.id).not.toMatch(/\{\{|\b(do|target|kw|trigger|glyph)\.[a-z]/);
      // Units and weapons show their stats as badges, so a vanilla one has no text.
      const hasText =
        (card.type !== 'unit' && card.type !== 'weapon') || card.effects.length || card.keywords?.length;
      if (hasText) {
        expect(text.length, card.id).toBeGreaterThan(3);
      }
    }
    for (const reaction of Object.values(db.elements.reactions)) {
      expect(effectsText(db, reaction.effects)).not.toMatch(/\{\{|do\./);
    }
  });

  it('keeps every card within the point budget (or documents why not)', () => {
    const offBudget = db.pool.map((card) => cardBalance(db, card)).filter((balance) => !balance.ok);
    expect(offBudget.map((balance) => `${balance.id} ${balance.delta}`)).toEqual([]);
  });

  it('keeps Harvest and the Wheel of the Year for Hazel', () => {
    expect(db.heroList.filter((hero) => hero.keepsSeasons).map((hero) => hero.element)).toEqual(['harvest']);
    for (const deck of db.decks) {
      expect(deck.secondary, deck.id).not.toBe('harvest');
    }
  });

  it('ships legal starter decks', () => {
    expect(db.decks).toHaveLength(10);
    for (const deck of db.decks) {
      expect(deckProblems(db, deck.hero, deck.secondary, deck.cards), deck.name).toEqual([]);
    }
  });
});
