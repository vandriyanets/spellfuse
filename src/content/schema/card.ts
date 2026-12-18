import { z } from 'zod';
import {
  CARD_TYPES,
  ELEMENTS,
  GLYPH_WHEN,
  isPickTarget,
  KEYWORDS,
  RARITIES,
  WEAPON_KEYWORDS,
} from './constants';
import { type Effect, EffectSchema } from './effect';

/** A shorter prompt can't describe a card well enough for the image generator. */
const MIN_PROMPT_LENGTH = 20;
/** The most mana a mage can have (rules.json `maxMana`; content.test checks they agree). */
export const MAX_CARD_COST = 10;

export const ArtSchema = z
  .object({
    image: z
      .string()
      .regex(/^art\/(cards|heroes|tokens|powers|boards|menu|seasons)\/[a-z0-9-]+\.(png|webp|jpg|jpeg)$/),
    prompt: z.string().min(MIN_PROMPT_LENGTH),
  })
  .strict();

export const CardSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9-]+$/),
    name: z.string().min(2),
    element: z.enum(ELEMENTS),
    type: z.enum(CARD_TYPES),
    rarity: z.enum(RARITIES),
    cost: z.number().int().min(0).max(MAX_CARD_COST),
    attack: z.number().int().min(0).optional(),
    health: z.number().int().min(1).optional(),
    /** Weapons only: how many attacks the weapon has before it breaks. */
    durability: z.number().int().min(1).optional(),
    keywords: z.array(z.enum(KEYWORDS)).optional(),
    attunement: z.number().int().min(1).optional(),
    effects: z.array(EffectSchema).default([]),
    echo: z.boolean().optional(),
    overcharge: z
      .object({ lock: z.number().int().min(1), effects: z.array(EffectSchema) })
      .strict()
      .optional(),
    glyph: z
      .object({ when: z.enum(GLYPH_WHEN) })
      .strict()
      .optional(),
    /** 0-cost helper spells such as Spark cannot be fused. */
    noFuse: z.boolean().optional(),
    token: z.boolean().optional(),
    flavor: z.string(),
    textOverride: z.string().optional(),
    art: ArtSchema,
    balance: z.object({ note: z.string() }).strict().optional(),
  })
  .strict()
  .superRefine((card, ctx) => {
    for (const message of cardIssues(card)) {
      ctx.addIssue({ code: 'custom', message });
    }
  });
export type CardDef = z.infer<typeof CardSchema>;

interface CardShape {
  id: string;
  type: (typeof CARD_TYPES)[number];
  attack?: number;
  health?: number;
  durability?: number;
  keywords?: string[];
  glyph?: object;
  effects: Effect[];
  overcharge?: { effects: Effect[] };
}

/** A weapon has Attack and Durability, no Health, and only weapon keywords. */
function weaponIssues(card: CardShape): string[] {
  const issues: string[] = [];
  if (card.attack === undefined || card.durability === undefined) {
    issues.push(`${card.id}: weapons need attack and durability`);
  }
  if (card.health !== undefined) {
    issues.push(`${card.id}: weapons have durability, not health`);
  }
  const weaponKeywords: readonly string[] = WEAPON_KEYWORDS;
  const wrong = card.keywords?.filter((keyword) => !weaponKeywords.includes(keyword)) ?? [];
  if (wrong.length) {
    issues.push(`${card.id}: weapons can't have ${wrong.join(', ')}`);
  }
  return issues;
}

/** Only units have Attack/Health and keywords (weapons have their own rules), only weapons Durability. */
function statIssues(card: CardShape): string[] {
  if (card.type === 'weapon') {
    return weaponIssues(card);
  }
  const issues: string[] = [];
  if (card.type === 'unit' && (card.attack === undefined || card.health === undefined)) {
    issues.push(`${card.id}: units need attack and health`);
  }
  const hasStats = card.attack !== undefined || card.health !== undefined || !!card.keywords?.length;
  if (card.type !== 'unit' && hasStats) {
    issues.push(`${card.id}: only units and weapons have stats/keywords`);
  }
  if (card.durability !== undefined) {
    issues.push(`${card.id}: only weapons have durability`);
  }
  return issues;
}

/** Glyphs need "glyph.when"; only unit effects have triggers ("on"); one picked target per effect list. */
function effectIssues(card: CardShape): string[] {
  const issues: string[] = [];
  if (card.type === 'glyph' && !card.glyph) {
    issues.push(`${card.id}: glyph needs "glyph.when"`);
  }
  if (card.type !== 'glyph' && card.glyph) {
    issues.push(`${card.id}: only glyphs have "glyph"`);
  }
  if (card.type === 'unit' && card.effects.some((effect) => !effect.on)) {
    issues.push(`${card.id}: unit effects need a trigger ("on")`);
  }
  if (card.type !== 'unit' && card.effects.some((effect) => effect.on)) {
    issues.push(`${card.id}: only units have triggered effects`);
  }
  for (const effects of [card.effects, card.overcharge?.effects ?? []]) {
    const picks = new Set(
      effects
        .filter((effect) => isPickTarget(effect.target))
        .map((effect) => `${effect.on ?? ''}:${effect.target}`),
    );
    if (picks.size > 1) {
      issues.push(`${card.id}: effects may share only one picked target`);
    }
  }
  return issues;
}

const cardIssues = (card: CardShape): string[] => [...statIssues(card), ...effectIssues(card)];
