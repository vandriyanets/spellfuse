import { z } from 'zod';
import { loadRawContent, type RawContent } from './raw';
import {
  type ArtStyle,
  ArtStyleSchema,
  type BoardDef,
  BoardSchema,
  type CardDef,
  CardSchema,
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

export type { RawContent } from './raw';

const ELEMENT_ORDER = ['fire', 'water', 'earth', 'air', 'nature', 'harvest', 'arcane'];
const fileName = (path: string) => path.replace(/^.*\//, '').replace(/\.json$/, '');
const folderName = (path: string) => path.split('/').slice(-2, -1)[0];

export class ContentError extends Error {}

function parse<T>(schema: z.ZodType<T>, data: unknown, where: string): T {
  const r = schema.safeParse(data);
  if (!r.success) {
    const issues = r.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n');
    throw new ContentError(`Invalid content in ${where}:\n${issues}`);
  }
  return r.data;
}

export function buildDB(raw: RawContent, ruleOverrides: Partial<Rules> = {}): ContentDB {
  const cards = new Map<string, CardDef>();
  const pool: CardDef[] = [];
  const add = (c: CardDef, where: string) => {
    if (cards.has(c.id)) throw new ContentError(`Duplicate card id "${c.id}" in ${where}`);
    cards.set(c.id, c);
  };
  for (const [file, data] of Object.entries(raw.cards)) {
    const c = parse(CardSchema, data, file);
    if (fileName(file) !== c.id) throw new ContentError(`${file}: file name must be the card id "${c.id}"`);
    if (folderName(file) !== c.element)
      throw new ContentError(`${file}: a ${c.element} card belongs in cards/${c.element}/`);
    if (c.token) throw new ContentError(`${file}: tokens belong in content/tokens/`);
    add(c, file);
    pool.push(c);
  }
  for (const [file, data] of Object.entries(raw.tokens)) {
    const t = parse(CardSchema, data, file);
    if (fileName(file) !== t.id) throw new ContentError(`${file}: file name must be the token id "${t.id}"`);
    add({ ...t, token: true }, file);
  }
  pool.sort(
    (a, b) =>
      ELEMENT_ORDER.indexOf(a.element) - ELEMENT_ORDER.indexOf(b.element) ||
      a.cost - b.cost ||
      a.name.localeCompare(b.name),
  );
  const heroList = parse(z.array(HeroSchema), raw.heroes, 'heroes.json');
  const heroes = new Map(heroList.map((h) => [h.id, h]));
  const elements = parse(ElementsSchema, raw.elements, 'elements.json');
  const rules = { ...parse(RulesSchema, raw.rules, 'rules.json'), ...ruleOverrides };
  const decks = parse(z.array(DeckSchema), raw.decks, 'decks.json');
  const artStyle = parse(ArtStyleSchema, raw.artStyle, 'art-style.json');
  const boards = parse(z.array(BoardSchema), raw.boards, 'boards.json');
  const menu = parse(z.array(MenuSceneSchema), raw.menu, 'menu.json');
  const seasons = parse(SeasonsSchema, raw.seasons, 'seasons.json');
  for (const m of menu)
    for (const h of m.heroes)
      if (!heroes.has(h)) throw new ContentError(`menu.json: ${m.id} names unknown hero "${h}"`);
  return { cards, pool, heroes, heroList, elements, rules, decks, artStyle, boards, menu, seasons };
}

export const rawContent: RawContent = loadRawContent();

let cached: ContentDB | null = null;
/** The default content database built from /content. */
export function getDB(): ContentDB {
  cached ??= buildDB(rawContent);
  return cached;
}

export function cardOf(db: ContentDB, id: string): CardDef {
  const c = db.cards.get(id);
  if (!c) throw new ContentError(`Unknown card "${id}"`);
  return c;
}

export function heroElement(db: ContentDB, heroId: string): Element {
  const h = db.heroes.get(heroId);
  if (!h) throw new ContentError(`Unknown hero "${heroId}"`);
  return h.element;
}
