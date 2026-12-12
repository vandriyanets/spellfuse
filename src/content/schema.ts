import { z } from 'zod';

export const ELEMENTS = ['fire', 'water', 'earth', 'air', 'arcane'] as const;
export const CORE_ELEMENTS = ['fire', 'water', 'earth', 'air'] as const;
export const KEYWORDS = ['guardian', 'swift', 'ranged', 'barrier', 'lifebond', 'elusive'] as const;
export const RARITIES = ['common', 'rare', 'epic', 'legendary'] as const;
export const CARD_TYPES = ['unit', 'spell', 'glyph'] as const;
export const TRIGGERS = ['arrive', 'farewell', 'dawn', 'dusk', 'spellsong'] as const;
export const GLYPH_WHEN = [
  'enemy-unit-played',
  'enemy-attacks',
  'enemy-spell',
  'friendly-unit-faints',
] as const;
export const DURATIONS = ['permanent', 'turn', 'until-your-next-turn'] as const;

/** Targets the player chooses. A card has at most one picked target, shared by all its effects. */
export const PICK_TARGETS = [
  'any-character',
  'enemy-character',
  'enemy-unit',
  'friendly-unit',
  'any-unit',
  'friendly-character',
] as const;

/** Targets resolved automatically. */
export const AUTO_TARGETS = [
  'self',
  'enemy-hero',
  'friendly-hero',
  'all-enemy-units',
  'all-friendly-units',
  'all-other-friendly-units',
  'all-units',
  'all-enemy-characters',
  'all-friendly-characters',
  'random-enemy-unit',
  'random-enemy-character',
  'random-other-enemy-unit',
  'neighbours',
  'trigger-unit',
] as const;

export const ACTIONS = [
  'damage',
  'heal',
  'armor',
  'draw',
  'summon',
  'buff',
  'giveKeyword',
  'freeze',
  'hush',
  'bounce',
  'destroy',
  'transform',
  'addToHand',
  'costModify',
  'counter',
  'gainMana',
] as const;

export type Element = (typeof ELEMENTS)[number];
export type CoreElement = (typeof CORE_ELEMENTS)[number];
export type Keyword = (typeof KEYWORDS)[number];
export type Rarity = (typeof RARITIES)[number];
export type CardType = (typeof CARD_TYPES)[number];
export type Trigger = (typeof TRIGGERS)[number];
export type GlyphWhen = (typeof GLYPH_WHEN)[number];
export type PickTarget = (typeof PICK_TARGETS)[number];
export type AutoTarget = (typeof AUTO_TARGETS)[number];
export type TargetSpec = PickTarget | AutoTarget;
export type EffectAction = (typeof ACTIONS)[number];

export const isPickTarget = (t: TargetSpec | undefined): t is PickTarget =>
  !!t && (PICK_TARGETS as readonly string[]).includes(t);

export const EffectSchema = z
  .object({
    on: z.enum(TRIGGERS).optional(),
    do: z.enum(ACTIONS),
    amount: z.number().int().optional(),
    target: z.enum([...PICK_TARGETS, ...AUTO_TARGETS]).optional(),
    count: z.number().int().min(1).optional(),
    /** Card id for summon / transform / addToHand. `trigger-card` = the card that set off a glyph. */
    token: z.string().optional(),
    attack: z.number().int().optional(),
    health: z.number().int().optional(),
    keyword: z.enum(KEYWORDS).optional(),
    duration: z.enum(DURATIONS).optional(),
    filter: z
      .object({ maxCost: z.number().int().optional(), maxAttack: z.number().int().optional() })
      .strict()
      .optional(),
    if: z
      .object({ spellsThisTurn: z.number().int().min(1) })
      .strict()
      .optional(),
  })
  .strict();
export type Effect = z.infer<typeof EffectSchema>;

export const ArtSchema = z
  .object({
    image: z.string().regex(/^art\/(cards|heroes|tokens)\/[a-z0-9-]+\.(png|webp|jpg|jpeg)$/),
    prompt: z.string().min(20),
  })
  .strict();

export const CardSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9-]+$/),
    name: z.string().min(2),
    element: z.enum(ELEMENTS),
    type: z.enum(CARD_TYPES),
    rarity: z.enum(RARITIES),
    cost: z.number().int().min(0).max(10),
    attack: z.number().int().min(0).optional(),
    health: z.number().int().min(1).optional(),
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
  .superRefine((c, ctx) => {
    if (c.type === 'unit' && (c.attack === undefined || c.health === undefined)) {
      ctx.addIssue({ code: 'custom', message: `${c.id}: units need attack and health` });
    }
    if (c.type !== 'unit' && (c.attack !== undefined || c.health !== undefined || c.keywords?.length)) {
      ctx.addIssue({ code: 'custom', message: `${c.id}: only units have stats/keywords` });
    }
    if (c.type === 'glyph' && !c.glyph)
      ctx.addIssue({ code: 'custom', message: `${c.id}: glyph needs "glyph.when"` });
    if (c.type !== 'glyph' && c.glyph)
      ctx.addIssue({ code: 'custom', message: `${c.id}: only glyphs have "glyph"` });
    if (c.type === 'unit' && c.effects.some((e) => !e.on)) {
      ctx.addIssue({ code: 'custom', message: `${c.id}: unit effects need a trigger ("on")` });
    }
    if (c.type !== 'unit' && c.effects.some((e) => e.on)) {
      ctx.addIssue({ code: 'custom', message: `${c.id}: only units have triggered effects` });
    }
    for (const list of [c.effects, c.overcharge?.effects ?? []]) {
      const picks = new Set(
        list.filter((e) => isPickTarget(e.target)).map((e) => `${e.on ?? ''}:${e.target}`),
      );
      if (picks.size > 1) {
        ctx.addIssue({ code: 'custom', message: `${c.id}: effects may share only one picked target` });
      }
    }
  });
export type CardDef = z.infer<typeof CardSchema>;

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
