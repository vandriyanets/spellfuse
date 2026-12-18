import type { ContentDB } from './db';
import { type BoardDef, type CardDef, type HeroDef, isElement, SEASONS } from './schema';

export interface ArtEntry {
  id: string;
  name: string;
  kind: 'card' | 'token' | 'hero' | 'power' | 'board' | 'menu' | 'season';
  element: string;
  /** Path relative to /public, e.g. art/cards/fire-ember-newt.png */
  image: string;
  /** The full prompt to paste into an image generator. */
  prompt: string;
  /** Width:height; square unless set (battlefields are 4:3, title screens 16:9). */
  aspect?: '4:3' | '16:9';
}

type Framing = 'hero' | 'power' | 'board' | 'menu';

/** A prompt subject always ends with a full stop. */
const sentence = (subject: string): string => subject.trim().replace(/\.?$/, '.');

/** Shared style prefix + subject + element accent + the hero / power framing + suffix. */
export function fullPrompt(db: ContentDB, subject: string, element: string, framing?: Framing): string {
  const style = db.artStyle;
  const accent = isElement(element) ? style.elementAccents[element] : '';
  const mood = isElement(element) ? style.elementStyles?.[element] : undefined;
  const framingSuffixes = {
    hero: style.heroSuffix,
    power: style.powerSuffix,
    board: style.boardSuffix,
    menu: style.menuSuffix,
  };
  const frame = framing ? framingSuffixes[framing] : (mood?.cardSuffix ?? '');
  return [
    mood?.prefix ?? style.prefix,
    `Subject: ${sentence(subject)}`,
    accent,
    frame,
    mood?.suffix ?? style.suffix,
  ]
    .filter(Boolean)
    .join(' ');
}

export function cardArtEntry(db: ContentDB, card: CardDef): ArtEntry {
  return {
    id: card.id,
    name: card.name,
    kind: card.token ? 'token' : 'card',
    element: card.element,
    image: card.art.image,
    prompt: fullPrompt(db, card.art.prompt, card.element),
  };
}

export function heroArtEntry(db: ContentDB, hero: HeroDef): ArtEntry {
  return {
    id: hero.id,
    name: hero.name,
    kind: 'hero',
    element: hero.element,
    image: hero.art.image,
    prompt: fullPrompt(db, hero.art.prompt, hero.element, 'hero'),
  };
}

/** The emblem on a hero's power button; its id is the image name, e.g. power-fire. */
export function powerArtEntry(db: ContentDB, hero: HeroDef): ArtEntry {
  const { art } = hero.power;
  return {
    id: art.image.replace(/^.*\/|\.[a-z]+$/g, ''),
    name: hero.power.name,
    kind: 'power',
    element: hero.element,
    image: art.image,
    prompt: fullPrompt(db, art.prompt, hero.element, 'power'),
  };
}

/** A battlefield painting (4:3, behind the battle table). */
export function boardArtEntry(db: ContentDB, board: BoardDef & { art: object }): ArtEntry {
  return {
    id: board.id,
    name: board.name,
    kind: 'board',
    element: board.style ?? '',
    image: board.art.image,
    prompt: fullPrompt(db, board.art.prompt, board.style ?? '', 'board'),
    aspect: '4:3',
  };
}

/** A title-screen painting (16:9) with some of the heroes. */
export function menuArtEntry(db: ContentDB, scene: ContentDB['menu'][number]): ArtEntry {
  return {
    id: scene.id,
    name: scene.id,
    kind: 'menu',
    element: scene.style ?? '',
    image: scene.art.image,
    prompt: fullPrompt(db, scene.art.prompt, scene.style ?? '', 'menu'),
    aspect: '16:9',
  };
}

const seasonEntry = (id: string, image: string, prompt: string): ArtEntry => ({
  id,
  name: id,
  kind: 'season',
  element: 'harvest',
  image,
  prompt,
});

/** The Wheel of the Year: each season's emblem and the texture of its quarter, in their own style. */
export function seasonArtEntries(db: ContentDB): ArtEntry[] {
  const style = db.artStyle.seasonStyle;
  const prompt = (subject: string, framing: string) =>
    [style.prefix, `Subject: ${sentence(subject)}`, framing, style.suffix].join(' ');
  return SEASONS.flatMap((season) => {
    const { art, field } = db.seasons.seasons[season];
    return [
      seasonEntry(`season-${season}`, art.image, prompt(art.prompt, style.emblemSuffix)),
      seasonEntry(`season-${season}-field`, field.image, prompt(field.prompt, style.fieldSuffix)),
    ];
  });
}

export function allArtEntries(db: ContentDB): ArtEntry[] {
  const tokens = [...db.cards.values()].filter((card) => card.token);
  return [
    ...db.menu.map((scene) => menuArtEntry(db, scene)),
    ...db.boards.flatMap((board) => (board.art ? [boardArtEntry(db, { ...board, art: board.art })] : [])),
    ...db.heroList.map((hero) => heroArtEntry(db, hero)),
    ...db.heroList.map((hero) => powerArtEntry(db, hero)),
    ...seasonArtEntries(db),
    ...db.pool.map((card) => cardArtEntry(db, card)),
    ...tokens.map((card) => cardArtEntry(db, card)),
  ];
}
