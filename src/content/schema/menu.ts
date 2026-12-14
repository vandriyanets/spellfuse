import { z } from 'zod';
import { ArtSchema } from './card';
import { ELEMENTS } from './constants';

/**
 * A title-screen painting (16:9, art/menu/). The main menu cycles through them, cross-fading.
 * `focus` is where the heroes stand, so the menu can keep its panel off them.
 */
export const MenuSceneSchema = z
  .object({
    id: z.string().regex(/^menu-[a-z-]+$/),
    /** Heroes in the picture (ids from heroes.json). */
    heroes: z.array(z.string()).min(1),
    art: ArtSchema,
    focus: z.enum(['left', 'right', 'bottom', 'sides']),
    /** Paint it in this element's mood (art-style.json elementStyles), e.g. "silk". */
    style: z.enum(ELEMENTS).optional(),
  })
  .strict();
export type MenuScene = z.infer<typeof MenuSceneSchema>;
