import type { AmbientEffect } from '../../../../content/schema';
import { Dangler } from './Dangler';
import { Glow } from './Glow';
import { Flyer, Scurry, Streak } from './movers';
import { Particles } from './Particles';
import type { EffectEntry } from './types';
import { Drip, Leaper, Ripple } from './water';

/**
 * Every ambient effect a battlefield can list in content/boards.json. To add one: write the
 * component, add its id to AMBIENT_EFFECTS (src/content/schema/board.ts) and register it here.
 */
export const EFFECTS: Record<AmbientEffect, EffectEntry> = {
  flyer: { kind: 'event', Instance: Flyer, maxAlive: 3 },
  dangler: { kind: 'event', Instance: Dangler, maxAlive: 2 },
  drip: { kind: 'event', Instance: Drip, maxAlive: 3 },
  ripple: { kind: 'event', Instance: Ripple, maxAlive: 4 },
  leaper: { kind: 'event', Instance: Leaper, maxAlive: 1 },
  streak: { kind: 'event', Instance: Streak, maxAlive: 3 },
  scurry: { kind: 'event', Instance: Scurry, maxAlive: 1 },
  particles: { kind: 'steady', Component: Particles },
  glow: { kind: 'steady', Component: Glow },
};
