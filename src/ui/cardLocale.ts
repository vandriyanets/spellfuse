import type { ContentDB } from '../content/db';

/** One entry of content/locales/<lang>.json, keyed by card, hero, Reaction, starter deck or battlefield id. */
type Entry = { name?: string; flavor?: string; title?: string; power?: string; description?: string };
type Overrides = Record<string, Entry>;

/** content/locales/<lang>.json files. */
const files = import.meta.glob<{ default: Overrides }>('/content/locales/*.json', { eager: true });
const byLang = new Map<string, Overrides>(
  Object.entries(files).map(([path, mod]) => [path.replace(/^.*\/(.+)\.json$/, '$1'), mod.default]),
);

/** The English source text, remembered the first time each object is translated. */
const english = new Map<object, Required<Entry>>();
function source<T extends object>(obj: T, read: (o: T) => Partial<Entry>) {
  let en = english.get(obj);
  if (!en) {
    en = { name: '', flavor: '', title: '', power: '', description: '', ...read(obj) };
    english.set(obj, en);
  }
  return en;
}

/** Swap card, hero, Reaction, deck and battlefield texts to `lang`, falling back to the English source. */
export function applyCardLocale(db: ContentDB, lang: string) {
  const o = byLang.get(lang) ?? {};
  for (const c of db.cards.values()) {
    const en = source(c, (x) => ({ name: x.name, flavor: x.flavor }));
    c.name = o[c.id]?.name ?? en.name;
    c.flavor = o[c.id]?.flavor ?? en.flavor;
  }
  for (const h of db.heroList) {
    const en = source(h, (x) => ({ name: x.name, flavor: x.flavor, title: x.title, power: x.power.name }));
    h.name = o[h.id]?.name ?? en.name;
    h.flavor = o[h.id]?.flavor ?? en.flavor;
    h.title = o[h.id]?.title ?? en.title;
    h.power.name = o[h.id]?.power ?? en.power;
  }
  for (const r of Object.values(db.elements.reactions)) {
    const en = source(r, (x) => ({ name: x.name }));
    r.name = o[r.id]?.name ?? en.name;
  }
  for (const d of db.decks) {
    const en = source(d, (x) => ({ name: x.name, description: x.description }));
    d.name = o[d.id]?.name ?? en.name;
    d.description = o[d.id]?.description ?? en.description;
  }
  for (const b of db.boards) {
    const en = source(b, (x) => ({ name: x.name }));
    b.name = o[b.id]?.name ?? en.name;
  }
}
