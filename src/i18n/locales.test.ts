import { readFileSync } from 'node:fs';
import { afterAll, describe, expect, it } from 'vitest';
import { getDB } from '../content/db';
import { cardRulesText, infusionText, reactionText } from '../content/text';
import { i18n, LANGUAGES } from './core';
import enRules from './locales/en/rules.json';
import enUi from './locales/en/ui.json';

type Tree = { [k: string]: string | Tree };
const PLURAL = /_(zero|one|two|few|many|other)$/;

/** Flatten a locale file into dotted keys; plural variants collapse to their base key. */
function keys(tree: Tree, prefix = ''): Map<string, Set<string>> {
  const out = new Map<string, Set<string>>();
  for (const [k, v] of Object.entries(tree)) {
    if (typeof v !== 'string') {
      for (const [kk, forms] of keys(v, `${prefix}${k}.`)) out.set(kk, forms);
      continue;
    }
    // A suffix is a plural form only when the key also has an `_other` form (`do.bounce_many` is not).
    const m = k.match(PLURAL)?.[0] && `${k.replace(PLURAL, '')}_other` in tree ? k.match(PLURAL) : null;
    const base = `${prefix}${m ? k.slice(0, -m[0].length) : k}`;
    if (!out.has(base)) out.set(base, new Set());
    if (m) out.get(base)!.add(m[1]!);
  }
  return out;
}

const db = getDB();
const others = LANGUAGES.map((l) => l.code).filter((c) => c !== 'en');
const load = (lang: string, ns: string) =>
  JSON.parse(readFileSync(`src/i18n/locales/${lang}/${ns}.json`, 'utf8')) as Tree;

afterAll(() => {
  void i18n.changeLanguage('en');
});

describe.each(others)('%s translation', (lang) => {
  const categories = new Intl.PluralRules(lang).resolvedOptions().pluralCategories;

  it.each([
    ['ui', enUi],
    ['rules', enRules],
  ])('has every %s key, with all plural forms', (ns, en) => {
    const want = keys(en as Tree);
    const have = keys(load(lang, ns));
    for (const [key, forms] of want) {
      expect(have.has(key), `${lang}/${ns}: ${key}`).toBe(true);
      if (forms.size) for (const c of categories) expect(have.get(key)?.has(c), `${key}_${c}`).toBe(true);
    }
  });

  it('names every card, token, hero, Reaction and starter deck', () => {
    const o = JSON.parse(readFileSync(`content/locales/${lang}.json`, 'utf8')) as Record<
      string,
      Record<string, string>
    >;
    for (const c of db.cards.values()) expect(o[c.id]?.name && o[c.id]?.flavor, c.id).toBeTruthy();
    for (const h of db.heroList) expect(o[h.id]?.title && o[h.id]?.power, h.id).toBeTruthy();
    for (const r of Object.values(db.elements.reactions)) expect(o[r.id]?.name, r.id).toBeTruthy();
    for (const d of db.decks) expect(o[d.id]?.name && o[d.id]?.description, d.id).toBeTruthy();
    for (const b of db.boards) expect(o[b.id]?.name, b.id).toBeTruthy();
  });

  it('generates rules text without missing keys', () => {
    void i18n.changeLanguage(lang);
    const broken = /\{\{|\b(do|target|kw|trigger|glyph|stats|cond|duration)\.[a-z]/;
    for (const c of db.cards.values()) expect(cardRulesText(db, c).join(' '), c.id).not.toMatch(broken);
    for (const r of Object.values(db.elements.reactions)) expect(reactionText(db, r)).not.toMatch(broken);
    for (const el of Object.keys(db.elements.elements))
      expect(infusionText(db, el as keyof typeof db.elements.elements)).not.toMatch(broken);
    void i18n.changeLanguage('en');
  });
});
