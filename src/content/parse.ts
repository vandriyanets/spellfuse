import type { z } from 'zod';
import { type CardDef, CardSchema, type Element, type HeroDef, type MenuScene } from './schema';

/** Content that fails validation: the message names the file and every problem. */
export class ContentError extends Error {}

/** The order of elements in the card pool (and the Library): the mages' elements, then Arcane. */
const POOL_ELEMENT_RANK: Record<Element, number> = {
  fire: 0,
  water: 1,
  earth: 2,
  air: 3,
  nature: 4,
  silk: 5,
  harvest: 6,
  arcane: 7,
};
const fileName = (path: string): string => path.replace(/^.*\//, '').replace(/\.json$/, '');
const folderName = (path: string): string | undefined => path.split('/').slice(-2, -1)[0];

export function parse<T>(schema: z.ZodType<T>, data: unknown, where: string): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    const issues = result.error.issues.map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`);
    throw new ContentError(`Invalid content in ${where}:\n${issues.join('\n')}`);
  }
  return result.data;
}

export function parseCard(file: string, data: unknown): CardDef {
  const card = parse(CardSchema, data, file);
  if (fileName(file) !== card.id) {
    throw new ContentError(`${file}: file name must be the card id "${card.id}"`);
  }
  if (folderName(file) !== card.element) {
    throw new ContentError(`${file}: a ${card.element} card belongs in cards/${card.element}/`);
  }
  if (card.token) {
    throw new ContentError(`${file}: tokens belong in content/tokens/`);
  }
  return card;
}

export function parseToken(file: string, data: unknown): CardDef {
  const token = parse(CardSchema, data, file);
  if (fileName(file) !== token.id) {
    throw new ContentError(`${file}: file name must be the token id "${token.id}"`);
  }
  return { ...token, token: true };
}

export const byPoolOrder = (left: CardDef, right: CardDef): number =>
  POOL_ELEMENT_RANK[left.element] - POOL_ELEMENT_RANK[right.element] ||
  left.cost - right.cost ||
  left.name.localeCompare(right.name);

export function checkMenuHeroes(menu: MenuScene[], heroes: Map<string, HeroDef>): void {
  for (const scene of menu) {
    for (const heroId of scene.heroes) {
      if (!heroes.has(heroId)) {
        throw new ContentError(`menu.json: ${scene.id} names unknown hero "${heroId}"`);
      }
    }
  }
}
