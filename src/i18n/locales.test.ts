import { readFileSync } from 'node:fs';
import { afterAll, describe, expect, it } from 'vitest';
import { getDB } from '../content/db';
import { isElement } from '../content/schema';
import { cardRulesText, infusionText, reactionText } from '../content/text';
import { i18n, LANGUAGES } from './core';
import enRules from './locales/en/rules.json';
import enUi from './locales/en/ui.json';

type Tree = { [key: string]: string | Tree };
const PLURAL = /_(zero|one|two|few|many|other)$/;

/** A key's plural suffix (`_one`, `_few`…), only when the key also has an `_other` form (`do.bounce_many` has none). */
function pluralForm(key: string, siblings: Tree): RegExpMatchArray | null {
  const match = key.match(PLURAL);
  return match && `${key.replace(PLURAL, '')}_other` in siblings ? match : null;
}

/** Flatten a locale file into dotted keys; plural variants collapse to their base key. */
function keys(tree: Tree, prefix = ''): Map<string, Set<string>> {
  const flat = new Map<string, Set<string>>();
  for (const [key, value] of Object.entries(tree)) {
    if (typeof value !== 'string') {
      for (const [nestedKey, forms] of keys(value, `${prefix}${key}.`)) {
        flat.set(nestedKey, forms);
      }
      continue;
    }
    const plural = pluralForm(key, tree);
    const base = `${prefix}${plural ? key.slice(0, -plural[0].length) : key}`;
    const forms = flat.get(base) ?? new Set<string>();
    if (plural?.[1]) {
      forms.add(plural[1]);
    }
    flat.set(base, forms);
  }
  return flat;
}

const db = getDB();
const others = LANGUAGES.map((language) => language.code).filter((code) => code !== 'en');
const load = (language: string, namespace: string) =>
  JSON.parse(readFileSync(`src/i18n/locales/${language}/${namespace}.json`, 'utf8')) as Tree;

afterAll(() => {
  void i18n.changeLanguage('en');
});

describe.each(others)('%s translation', (language) => {
  const categories = new Intl.PluralRules(language).resolvedOptions().pluralCategories;

  it.each([
    ['ui', enUi],
    ['rules', enRules],
  ])('has every %s key, with all plural forms', (namespace, english) => {
    const wanted = keys(english as Tree);
    const translated = keys(load(language, namespace));
    for (const [key, forms] of wanted) {
      expect(translated.has(key), `${language}/${namespace}: ${key}`).toBe(true);
      if (forms.size) {
        for (const category of categories) {
          expect(translated.get(key)?.has(category), `${key}_${category}`).toBe(true);
        }
      }
    }
  });

  it('names every card, token, hero, Reaction and starter deck', () => {
    const names = JSON.parse(readFileSync(`content/locales/${language}.json`, 'utf8')) as Record<
      string,
      Record<string, string>
    >;
    for (const card of db.cards.values()) {
      expect(names[card.id]?.name && names[card.id]?.flavor, card.id).toBeTruthy();
    }
    for (const hero of db.heroList) {
      expect(names[hero.id]?.title && names[hero.id]?.power, hero.id).toBeTruthy();
    }
    for (const reaction of Object.values(db.elements.reactions)) {
      expect(names[reaction.id]?.name, reaction.id).toBeTruthy();
    }
    for (const deck of db.decks) {
      expect(names[deck.id]?.name && names[deck.id]?.description, deck.id).toBeTruthy();
    }
    for (const board of db.boards) {
      expect(names[board.id]?.name, board.id).toBeTruthy();
    }
  });

  it('generates rules text without missing keys', () => {
    void i18n.changeLanguage(language);
    const broken = /\{\{|\b(do|target|kw|trigger|glyph|stats|cond|duration)\.[a-z]/;
    for (const card of db.cards.values()) {
      expect(cardRulesText(db, card).join(' '), card.id).not.toMatch(broken);
    }
    for (const reaction of Object.values(db.elements.reactions)) {
      expect(reactionText(db, reaction)).not.toMatch(broken);
    }
    for (const element of Object.keys(db.elements.elements).filter(isElement)) {
      expect(infusionText(db, element)).not.toMatch(broken);
    }
    void i18n.changeLanguage('en');
  });
});
