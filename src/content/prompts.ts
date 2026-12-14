import type { ContentDB } from './db';
import type { BoardDef, CardDef, HeroDef } from './schema';

export interface ArtEntry {
  id: string;
  name: string;
  kind: 'card' | 'token' | 'hero' | 'power' | 'board' | 'menu';
  element: string;
  /** Path relative to /public, e.g. art/cards/fire-ember-newt.png */
  image: string;
  /** The full prompt to paste into an image generator. */
  prompt: string;
  /** Width:height; square unless set (battlefields are 4:3, title screens 16:9). */
  aspect?: '4:3' | '16:9';
}

/** Shared style prefix + subject + element accent + the hero / power framing + suffix. */
export function fullPrompt(
  db: ContentDB,
  subject: string,
  element: string,
  kind?: 'hero' | 'power' | 'board' | 'menu',
) {
  const st = db.artStyle;
  const accent = st.elementAccents[element as keyof typeof st.elementAccents] ?? '';
  const mood = st.elementStyles?.[element as keyof typeof st.elementAccents];
  const subj = subject.trim().replace(/\.?$/, '.');
  const framing = kind
    ? { hero: st.heroSuffix, power: st.powerSuffix, board: st.boardSuffix, menu: st.menuSuffix }[kind]
    : (mood?.cardSuffix ?? '');
  return [mood?.prefix ?? st.prefix, `Subject: ${subj}`, accent, framing, mood?.suffix ?? st.suffix]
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
    prompt: fullPrompt(db, h.art.prompt, h.element, 'hero'),
  };
}

/** The emblem on a hero's power button; its id is the image name, e.g. power-fire. */
export function powerArtEntry(db: ContentDB, h: HeroDef): ArtEntry {
  const { art } = h.power;
  return {
    id: art.image.replace(/^.*\/|\.[a-z]+$/g, ''),
    name: h.power.name,
    kind: 'power',
    element: h.element,
    image: art.image,
    prompt: fullPrompt(db, art.prompt, h.element, 'power'),
  };
}

/** A battlefield painting (4:3, behind the battle table). */
export function boardArtEntry(db: ContentDB, b: BoardDef & { art: object }): ArtEntry {
  return {
    id: b.id,
    name: b.name,
    kind: 'board',
    element: b.style ?? '',
    image: b.art.image,
    prompt: fullPrompt(db, b.art.prompt, b.style ?? '', 'board'),
    aspect: '4:3',
  };
}

/** A title-screen painting (16:9) with some of the heroes. */
export function menuArtEntry(db: ContentDB, m: ContentDB['menu'][number]): ArtEntry {
  return {
    id: m.id,
    name: m.id,
    kind: 'menu',
    element: m.style ?? '',
    image: m.art.image,
    prompt: fullPrompt(db, m.art.prompt, m.style ?? '', 'menu'),
    aspect: '16:9',
  };
}

export function allArtEntries(db: ContentDB): ArtEntry[] {
  return [
    ...db.menu.map((m) => menuArtEntry(db, m)),
    ...db.boards.flatMap((b) => (b.art ? [boardArtEntry(db, { ...b, art: b.art })] : [])),
    ...db.heroList.map((h) => heroArtEntry(db, h)),
    ...db.heroList.map((h) => powerArtEntry(db, h)),
    ...db.pool.map((c) => cardArtEntry(db, c)),
    ...[...db.cards.values()].filter((c) => c.token).map((c) => cardArtEntry(db, c)),
  ];
}
