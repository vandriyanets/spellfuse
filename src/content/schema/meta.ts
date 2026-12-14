import { z } from 'zod';
import { ArtSchema } from './card';
import { CORE_ELEMENTS, ELEMENTS, KEYWORDS, SECONDARY_ELEMENTS } from './constants';
import { EffectSchema } from './effect';

export const HeroSchema = z
  .object({
    id: z.string(),
    name: z.string(),
    title: z.string(),
    element: z.enum(CORE_ELEMENTS),
    /** Only a mage with this flag can equip weapons. */
    wieldsWeapons: z.boolean().optional(),
    /** `art` is the emblem on the hero power button (art/powers/power-<element>). */
    power: z.object({ name: z.string(), effects: z.array(EffectSchema), art: ArtSchema }).strict(),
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
    secondary: z.enum(SECONDARY_ELEMENTS),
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
    /**
     * An element painted in its own mood (Silk: darker, misty): replaces the shared prefix / suffix;
     * `cardSuffix` frames its cards and tokens (heroes, powers, boards and menus keep their own framing).
     */
    elementStyles: z
      .partialRecord(
        z.enum(ELEMENTS),
        z.object({ prefix: z.string(), suffix: z.string(), cardSuffix: z.string().optional() }).strict(),
      )
      .optional(),
    heroSuffix: z.string(),
    powerSuffix: z.string(),
    boardSuffix: z.string(),
    menuSuffix: z.string(),
  })
  .strict();
export type ArtStyle = z.infer<typeof ArtStyleSchema>;
