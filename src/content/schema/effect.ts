import { z } from 'zod';
import { ACTIONS, AUTO_TARGETS, DURATIONS, KEYWORDS, PICK_TARGETS, TRIGGERS } from './constants';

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
