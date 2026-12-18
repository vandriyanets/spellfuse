import type { Effect, EffectAction } from '../../content/schema';
import type { Ctx, Source } from '../context';
import type { TargetRef, Unit } from '../types';

/** One effect being resolved: what it does, who caused it, and what it hits. */
export interface EffectRun {
  effect: Effect;
  source: Source;
  targets: TargetRef[];
  /** The living units among `targets`. */
  units: () => Unit[];
  /** Spells and glyphs deal and heal extra: the caster's Attunement. */
  spellBonus: number;
  /** Extra damage from the caster's Summer blessing (spells and glyphs only). */
  seasonDamage: number;
}

export type EffectHandler = (ctx: Ctx, run: EffectRun) => void;

export type EffectHandlers = Record<EffectAction, EffectHandler>;
