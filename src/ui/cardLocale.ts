import type { ContentDB } from '../content/db';

type Overrides = Record<string, { name?: string; flavor?: string; title?: string }>;

/** content/locales/<lang>.json files, keyed by card or hero id. */
const files = import.meta.glob<{ default: Overrides }>('/content/locales/*.json', { eager: true });
const byLang = new Map<string, Overrides>(
  Object.entries(files).map(([path, mod]) => [path.replace(/^.*\/(.+)\.json$/, '$1'), mod.default]),
);

const english = new Map<string, { name: string; flavor: string; title?: string }>();

/** Swap card/hero names and flavor text to `lang`, falling back to the English source. */
export function applyCardLocale(db: ContentDB, lang: string) {
  const o = byLang.get(lang) ?? {};
  for (const c of db.cards.values()) {
    if (!english.has(c.id)) english.set(c.id, { name: c.name, flavor: c.flavor });
    const en = english.get(c.id)!;
    c.name = o[c.id]?.name ?? en.name;
    c.flavor = o[c.id]?.flavor ?? en.flavor;
  }
  for (const h of db.heroList) {
    if (!english.has(h.id)) english.set(h.id, { name: h.name, flavor: h.flavor, title: h.title });
    const en = english.get(h.id)!;
    h.name = o[h.id]?.name ?? en.name;
    h.flavor = o[h.id]?.flavor ?? en.flavor;
    h.title = o[h.id]?.title ?? en.title ?? h.title;
  }
}
