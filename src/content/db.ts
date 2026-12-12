import { z } from 'zod';
import artStyleRaw from '../../content/art-style.json';
import airCards from '../../content/cards/air.json';
import arcaneCards from '../../content/cards/arcane.json';
import earthCards from '../../content/cards/earth.json';
import fireCards from '../../content/cards/fire.json';
import waterCards from '../../content/cards/water.json';
import decksRaw from '../../content/decks.json';
import elementsRaw from '../../content/elements.json';
import heroesRaw from '../../content/heroes.json';
import rulesRaw from '../../content/rules.json';
import tokensRaw from '../../content/tokens.json';
import {
  type ArtStyle,
  ArtStyleSchema,
  type CardDef,
  CardSchema,
  type DeckDef,
  DeckSchema,
  type Element,
  type ElementsDef,
  ElementsSchema,
  type HeroDef,
  HeroSchema,
  type Rules,
  RulesSchema,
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
}

export interface RawContent {
  cardFiles: Record<string, unknown>;
  tokens: unknown;
  heroes: unknown;
  elements: unknown;
  rules: unknown;
  decks: unknown;
  artStyle: unknown;
}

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
  for (const [file, data] of Object.entries(raw.cardFiles)) {
    for (const c of parse(z.array(CardSchema), data, file)) {
      if (c.token) throw new ContentError(`${c.id}: tokens belong in tokens.json`);
      add(c, file);
      pool.push(c);
    }
  }
  for (const t of parse(z.array(CardSchema), raw.tokens, 'tokens.json'))
    add({ ...t, token: true }, 'tokens.json');
  const heroList = parse(z.array(HeroSchema), raw.heroes, 'heroes.json');
  const heroes = new Map(heroList.map((h) => [h.id, h]));
  const elements = parse(ElementsSchema, raw.elements, 'elements.json');
  const rules = { ...parse(RulesSchema, raw.rules, 'rules.json'), ...ruleOverrides };
  const decks = parse(z.array(DeckSchema), raw.decks, 'decks.json');
  const artStyle = parse(ArtStyleSchema, raw.artStyle, 'art-style.json');
  return { cards, pool, heroes, heroList, elements, rules, decks, artStyle };
}

export const rawContent: RawContent = {
  cardFiles: {
    'cards/fire.json': fireCards,
    'cards/water.json': waterCards,
    'cards/earth.json': earthCards,
    'cards/air.json': airCards,
    'cards/arcane.json': arcaneCards,
  },
  tokens: tokensRaw,
  heroes: heroesRaw,
  elements: elementsRaw,
  rules: rulesRaw,
  decks: decksRaw,
  artStyle: artStyleRaw,
};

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
