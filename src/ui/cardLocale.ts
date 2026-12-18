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
const englishSources = new Map<object, Required<Entry>>();
function source<T extends object>(item: T, read: (from: T) => Partial<Entry>): Required<Entry> {
  let original = englishSources.get(item);
  if (!original) {
    original = { name: '', flavor: '', title: '', power: '', description: '', ...read(item) };
    englishSources.set(item, original);
  }
  return original;
}

function localizeCards(db: ContentDB, overrides: Overrides): void {
  for (const card of db.cards.values()) {
    const original = source(card, (from) => ({ name: from.name, flavor: from.flavor }));
    card.name = overrides[card.id]?.name ?? original.name;
    card.flavor = overrides[card.id]?.flavor ?? original.flavor;
  }
}

function localizeHeroes(db: ContentDB, overrides: Overrides): void {
  for (const hero of db.heroList) {
    const original = source(hero, (from) => ({
      name: from.name,
      flavor: from.flavor,
      title: from.title,
      power: from.power.name,
    }));
    hero.name = overrides[hero.id]?.name ?? original.name;
    hero.flavor = overrides[hero.id]?.flavor ?? original.flavor;
    hero.title = overrides[hero.id]?.title ?? original.title;
    hero.power.name = overrides[hero.id]?.power ?? original.power;
  }
}

/** Reactions, starter decks and battlefields: just their names (and a deck's description). */
function localizeOthers(db: ContentDB, overrides: Overrides): void {
  for (const reaction of Object.values(db.elements.reactions)) {
    const original = source(reaction, (from) => ({ name: from.name }));
    reaction.name = overrides[reaction.id]?.name ?? original.name;
  }
  for (const deck of db.decks) {
    const original = source(deck, (from) => ({ name: from.name, description: from.description }));
    deck.name = overrides[deck.id]?.name ?? original.name;
    deck.description = overrides[deck.id]?.description ?? original.description;
  }
  for (const board of db.boards) {
    const original = source(board, (from) => ({ name: from.name }));
    board.name = overrides[board.id]?.name ?? original.name;
  }
}

/** Swap card, hero, Reaction, deck and battlefield texts to `lang`, falling back to the English source. */
export function applyCardLocale(db: ContentDB, lang: string): void {
  const overrides = byLang.get(lang) ?? {};
  localizeCards(db, overrides);
  localizeHeroes(db, overrides);
  localizeOthers(db, overrides);
}
