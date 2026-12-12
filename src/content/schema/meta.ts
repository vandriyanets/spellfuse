import { z } from 'zod';
import { ArtSchema } from './card';
import { CORE_ELEMENTS, ELEMENTS, KEYWORDS } from './constants';
import { EffectSchema } from './effect';

export const HeroSchema = z
  .object({
    id: z.string(),
    name: z.string(),
    title: z.string(),
    element: z.enum(CORE_ELEMENTS),
    power: z.object({ name: z.string(), effects: z.array(EffectSchema) }).strict(),
    flavor: z.string(),
    art: ArtSchema,
  })
  .strict();
export type HeroDef = z.infer<typeof HeroSchema>;

export const ReactionSchema = z
  .object({ id: z.string(), name: z.string(), effects: z.array(EffectSchema) })
  .strict();
export type ReactionDef = z.infer<typeof ReactionSchema>;

const InfusionSchema = z
  .object({
    attack: z.number().int(),
    health: z.number().int(),
    keywords: z.array(z.enum(KEYWORDS)),
    attunement: z.number().int(),
  })
  .strict();

export const ElementsSchema = z
  .object({
    elements: z.record(
      z.enum(ELEMENTS),
      z.object({ name: z.string(), color: z.string(), infusion: InfusionSchema }).strict(),
    ),
    reactions: z.record(z.string(), ReactionSchema),
  })
  .strict();
export type ElementsDef = z.infer<typeof ElementsSchema>;

export const RulesSchema = z
  .object({
    startingHealth: z.number().int(),
    maxMana: z.number().int(),
    boardSize: z.number().int(),
    handLimit: z.number().int(),
    deckSize: z.number().int(),
    maxCopies: z.number().int(),
    maxLegendaryCopies: z.number().int(),
    firstHand: z.number().int(),
    secondHand: z.number().int(),
    secondPlayerBonusCard: z.string(),
    /** Whether the first player draws on their very first turn. */
    firstTurnDraw: z.boolean(),
    fusionDiscount: z.number().int(),
    fusionsPerTurn: z.number().int(),
    infusionCost: z.number().int(),
    maxInfusions: z.number().int(),
    maxGlyphs: z.number().int(),
    heroPowerCost: z.number().int(),
    echoCostIncrease: z.number().int(),
    turnCap: z.number().int(),
  })
  .strict();
export type Rules = z.infer<typeof RulesSchema>;

export const DeckSchema = z
  .object({
    id: z.string(),
    name: z.string(),
    hero: z.string(),
    secondary: z.enum(CORE_ELEMENTS),
    description: z.string(),
    cards: z.array(z.string()),
  })
  .strict();
export type DeckDef = z.infer<typeof DeckSchema>;

export const ArtStyleSchema = z
  .object({
    size: z.string(),
    format: z.string(),
    prefix: z.string(),
    suffix: z.string(),
    elementAccents: z.record(z.enum(ELEMENTS), z.string()),
    heroSuffix: z.string(),
  })
  .strict();
export type ArtStyle = z.infer<typeof ArtStyleSchema>;
