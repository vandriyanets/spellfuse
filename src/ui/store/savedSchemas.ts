import { z } from 'zod';
import type { Difficulty } from '../../ai';
import { SECONDARY_ELEMENTS } from '../../content/schema';
import type { ArenaRun } from '../../modes/arena';
import { PERCENT } from '../units';
import { BOARD_SIZES, type Settings } from './types';

/** What localStorage may hold, checked on load (see loadParsed). */

const DIFFICULTY_LEVELS = ['easy', 'normal', 'hard'] as const satisfies readonly Difficulty[];
const volume = z.number().min(0).max(PERCENT);

/** Saved settings; fields missing from older saves take their defaults. */
export const SavedSettingsSchema = z
  .object({
    language: z.string(),
    aiSpeed: z.enum(['slow', 'normal', 'fast']),
    theme: z.enum(['system', 'light', 'dark']),
    reducedMotion: z.enum(['system', 'on', 'off']),
    boardSize: z.enum(BOARD_SIZES),
    heroSize: z.enum(BOARD_SIZES),
    sound: z.enum(['on', 'off']),
    volume,
    sfxVolume: volume,
    uiVolume: volume,
    musicVolume: volume,
  })
  .partial() satisfies z.ZodType<Partial<Settings>>;

const count = z.number().int().min(0);
const HeroChoiceSchema = z.object({ heroId: z.string(), secondary: z.enum(SECONDARY_ELEMENTS) });

/** An Arena run in progress (it survives a reload). */
export const ArenaRunSchema = z.object({
  version: z.literal(1),
  difficulty: z.enum(DIFFICULTY_LEVELS),
  status: z.enum(['hero', 'draft', 'ready', 'done']),
  heroOptions: z.array(HeroChoiceSchema),
  hero: HeroChoiceSchema.optional(),
  picks: z.array(z.string()),
  offer: z.array(z.string()),
  wins: count,
  losses: count,
  history: z.array(z.object({ opponent: z.string(), heroId: z.string(), won: z.boolean() })),
  rng: z.number(),
  startedAt: z.number(),
}) satisfies z.ZodType<ArenaRun>;

/** The best Arena result so far. */
export const ArenaBestSchema = z.object({ best: count });
