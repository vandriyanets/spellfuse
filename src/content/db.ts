import { z } from 'zod';
import { byPoolOrder, ContentError, checkMenuHeroes, parse, parseCard, parseToken } from './parse';
import { loadRawContent, type RawContent } from './raw';
import {
  type ArtStyle,
  ArtStyleSchema,
  type BoardDef,
  BoardSchema,
  type CardDef,
  type DeckDef,
  DeckSchema,
  type Element,
  type ElementsDef,
  ElementsSchema,
  type HeroDef,
  HeroSchema,
  type MenuScene,
  MenuSceneSchema,
  type Rules,
  RulesSchema,
  type SeasonsDef,
  SeasonsSchema,
} from './schema';

export interface ContentDB {
  cards: Map<string, CardDef>;
  /** Cards that can appear in decks and drafts (no tokens). */
  pool: CardDef[];
  heroes: Map<string, HeroDef>;
  heroList: HeroDef[];
  elements: ElementsDef;
  rules: Rules;
  decks: DeckDef[];
  artStyle: ArtStyle;
  /** Battlefields; each battle picks one at random. */
  boards: BoardDef[];
  /** Title-screen paintings; the main menu shows one at random. */
  menu: MenuScene[];
  /** The Wheel of the Year, for mages who keep it. */
  seasons: SeasonsDef;
}

export { ContentError } from './parse';
export type { RawContent } from './raw';

export function buildDB(raw: RawContent, ruleOverrides: Partial<Rules> = {}): ContentDB {
  const cards = new Map<string, CardDef>();
  const add = (card: CardDef, where: string): void => {
    if (cards.has(card.id)) {
      throw new ContentError(`Duplicate card id "${card.id}" in ${where}`);
    }
    cards.set(card.id, card);
  };
  const pool = Object.entries(raw.cards).map(([file, data]) => {
    const card = parseCard(file, data);
    add(card, file);
    return card;
  });
  for (const [file, data] of Object.entries(raw.tokens)) {
    add(parseToken(file, data), file);
  }
  pool.sort(byPoolOrder);
  const heroList = parse(z.array(HeroSchema), raw.heroes, 'heroes.json');
  const heroes = new Map(heroList.map((hero) => [hero.id, hero]));
  const elements = parse(ElementsSchema, raw.elements, 'elements.json');
  const rules = parse(
    RulesSchema,
    { ...(raw.rules as object), ...ruleOverrides },
    'rules.json (with overrides)',
  );
  const decks = parse(z.array(DeckSchema), raw.decks, 'decks.json');
  const artStyle = parse(ArtStyleSchema, raw.artStyle, 'art-style.json');
  const boards = parse(z.array(BoardSchema), raw.boards, 'boards.json');
  const menu = parse(z.array(MenuSceneSchema), raw.menu, 'menu.json');
  const seasons = parse(SeasonsSchema, raw.seasons, 'seasons.json');
  checkMenuHeroes(menu, heroes);
  return { cards, pool, heroes, heroList, elements, rules, decks, artStyle, boards, menu, seasons };
}

export const rawContent: RawContent = loadRawContent();

let cached: ContentDB | null = null;
/** The default content database built from /content. */
export function getDB(): ContentDB {
  cached ??= buildDB(rawContent);
  return cached;
}

/** A card that must exist (ids from game state or content). Fails loudly instead of returning undefined. */
export function cardOf(db: ContentDB, id: string): CardDef {
  const card = db.cards.get(id);
  if (!card) {
    throw new ContentError(`Unknown card "${id}"`);
  }
  return card;
}

/** A hero that must exist (ids from game state or content). Fails loudly instead of returning undefined. */
export function heroOf(db: ContentDB, heroId: string): HeroDef {
  const hero = db.heroes.get(heroId);
  if (!hero) {
    throw new ContentError(`Unknown hero "${heroId}"`);
  }
  return hero;
}

/** Each mage's hero id is named after their element (hero-fire, hero-silk, …). */
export const heroIdFor = (element: Element): string => `hero-${element}`;

/** The battlefield with this id, or the first one (content always has at least one). */
export function boardOf(db: ContentDB, boardId: string): BoardDef {
  const board = db.boards.find((each) => each.id === boardId) ?? db.boards[0];
  if (!board) {
    throw new ContentError('boards.json has no battlefields');
  }
  return board;
}
