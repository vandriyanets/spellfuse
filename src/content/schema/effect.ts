import { z } from 'zod';
import { ACTIONS, AUTO_TARGETS, DURATIONS, KEYWORDS, PICK_TARGETS, SEASONS, TRIGGERS } from './constants';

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
    /** For buffWeapon: extra Durability. */
    durability: z.number().int().optional(),
    keyword: z.enum(KEYWORDS).optional(),
    duration: z.enum(DURATIONS).optional(),
    /** For setSeason: the season to turn the wheel to. */
    season: z.enum(SEASONS).optional(),
    /** Limits a picked target: cost / Attack caps, frozen units only, units without a keyword. */
    filter: z
      .object({
        maxCost: z.number().int().optional(),
        maxAttack: z.number().int().optional(),
        frozen: z.literal(true).optional(),
        lacks: z.enum(KEYWORDS).optional(),
      })
      .strict()
      .optional(),
    if: z
      .object({
        spellsThisTurn: z.number().int().min(1).optional(),
        hasWeapon: z.literal(true).optional(),
        /** An enemy unit is frozen. */
        enemyFrozen: z.literal(true).optional(),
        /** The source's owner is in this season (always false for mages without the Wheel). */
        season: z.enum(SEASONS).optional(),
      })
      .strict()
      .optional(),
  })
  .strict();
export type Effect = z.infer<typeof EffectSchema>;
