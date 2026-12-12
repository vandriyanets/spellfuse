import { z } from 'zod';
import { CARD_TYPES, ELEMENTS, GLYPH_WHEN, isPickTarget, KEYWORDS, RARITIES } from './constants';
import { EffectSchema } from './effect';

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
