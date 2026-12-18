import { z } from 'zod';
import { ArtSchema } from './card';
import { ELEMENTS } from './constants';

/**
 * Ambient effects a battlefield can use. Each id has a component in
 * src/ui/battle/board/effects/registry.ts (the type there makes sure none is missing).
 *  - event effects appear one at a time after random pauses (a bat flying past, a spider);
 *  - steady effects run all the time (drifting particles, flickering light).
 */
export const AMBIENT_EFFECTS = [
  'flyer',
  'dangler',
  'drip',
  'ripple',
  'leaper',
  'streak',
  'scurry',
  'particles',
  'glow',
] as const;
export type AmbientEffect = (typeof AMBIENT_EFFECTS)[number];

/** Drawings an effect can use; see src/ui/battle/board/sprites/. */
export const SPRITES = [
  'bat',
  'spider',
  'butterfly',
  'moth',
  'dragonfly',
  'fish',
  'mouse',
  'leaf',
  'ember',
  'firefly',
  'mote',
  'seed',
  'petal',
  'snow',
  'smoke',
] as const;
export type Sprite = (typeof SPRITES)[number];

/** Something in the game the field can react to (see src/ui/battle/board/signals.ts). */
export const BOARD_SIGNALS = ['impact', 'turn', 'win'] as const;
export type BoardSignal = (typeof BOARD_SIGNALS)[number];

const Range = z
  .tuple([z.number().nonnegative(), z.number().nonnegative()])
  .refine(([min, max]) => min <= max, { message: 'range must be [min, max]' });
const Unit = z.number().min(0).max(1);
/** More steady particles than this slow the battle screen down. */
const MAX_PARTICLES = 40;
/** Sprites drawn bigger than this look blurry. */
const MAX_SPRITE_SCALE = 4;

export const AmbientSpecSchema = z
  .object({
    effect: z.enum(AMBIENT_EFFECTS),
    sprite: z.enum(SPRITES).optional(),
    /** Event effects: seconds between appearances, [shortest, longest]; the pause is random. */
    every: Range.optional(),
    /** Event effects: chance that another one follows right after (a pair of bats). */
    burst: Unit.optional(),
    /** Steady effects: how many particles or lights. */
    count: z.number().int().min(1).max(MAX_PARTICLES).optional(),
    /** Where on the table it happens, as fractions of its width and height. */
    area: z
      .object({ x: z.tuple([Unit, Unit]), y: z.tuple([Unit, Unit]) })
      .strict()
      .optional(),
    /** Size multiplier, 1 = the sprite's natural size. */
    scale: z.number().positive().max(MAX_SPRITE_SCALE).optional(),
    color: z.string().optional(),
    /** Game moments that set it off at once (bats scatter on a big hit). */
    on: z.array(z.enum(BOARD_SIGNALS)).optional(),
  })
  .strict()
  .superRefine((spec, ctx) => {
    const steady = spec.effect === 'particles' || spec.effect === 'glow';
    if (!steady && !spec.every) {
      ctx.addIssue({ code: 'custom', message: `${spec.effect} needs "every"` });
    }
    if (steady && !spec.count) {
      ctx.addIssue({ code: 'custom', message: `${spec.effect} needs "count"` });
    }
  });
export type AmbientSpec = z.infer<typeof AmbientSpecSchema>;

export const BoardSchema = z
  .object({
    id: z.string().regex(/^board-[a-z-]+$/),
    name: z.string(),
    /** Background painting; without one the table keeps its plain wood. */
    art: ArtSchema.optional(),
    /** Paint it in this element's mood (art-style.json elementStyles), e.g. "silk". */
    style: z.enum(ELEMENTS).optional(),
    palette: z
      .object({
        /** Table color under (and instead of) the painting. */
        table: z.string(),
        /** Darkening over the painting so cards stay readable, 0..1. */
        dim: Unit,
        /** The dashed line between the two boards and the hint text. */
        line: z.string(),
        /** Glow color used by lights on this field. */
        light: z.string(),
      })
      .strict(),
    ambient: z.array(AmbientSpecSchema),
  })
  .strict();
export type BoardDef = z.infer<typeof BoardSchema>;
