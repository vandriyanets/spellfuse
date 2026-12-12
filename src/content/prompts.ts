import type { ContentDB } from './db';
import type { CardDef, HeroDef } from './schema';

export interface ArtEntry {
  id: string;
  name: string;
  kind: 'card' | 'token' | 'hero';
  element: string;
  /** Path relative to /public, e.g. art/cards/fire-ember-newt.png */
  image: string;
  /** The full prompt to paste into an image generator. */
  prompt: string;
}

/** Shared style prefix + card subject + element accent + suffix. */
export function fullPrompt(db: ContentDB, subject: string, element: string, hero = false) {
  const st = db.artStyle;
  const accent = st.elementAccents[element as keyof typeof st.elementAccents] ?? '';
  const subj = subject.trim().replace(/\.?$/, '.');
  return [st.prefix, `Subject: ${subj}`, accent, hero ? st.heroSuffix : '', st.suffix]
    .filter(Boolean)
    .join(' ');
}

export function cardArtEntry(db: ContentDB, c: CardDef): ArtEntry {
  return {
    id: c.id,
    name: c.name,
    kind: c.token ? 'token' : 'card',
    element: c.element,
    image: c.art.image,
    prompt: fullPrompt(db, c.art.prompt, c.element),
  };
}

export function heroArtEntry(db: ContentDB, h: HeroDef): ArtEntry {
  return {
    id: h.id,
    name: h.name,
    kind: 'hero',
    element: h.element,
    image: h.art.image,
    prompt: fullPrompt(db, h.art.prompt, h.element, true),
  };
}

export function allArtEntries(db: ContentDB): ArtEntry[] {
  return [
    ...db.heroList.map((h) => heroArtEntry(db, h)),
    ...db.pool.map((c) => cardArtEntry(db, c)),
    ...[...db.cards.values()].filter((c) => c.token).map((c) => cardArtEntry(db, c)),
  ];
}
