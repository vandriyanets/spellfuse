import type { ComponentType } from 'react';
import type { AmbientSpec } from '../../../../content/schema';

/** One appearance of an event effect (a single bat crossing). Calls onDone when it is over. */
export interface InstanceProps {
  spec: AmbientSpec;
  onDone: () => void;
}

/** A steady effect, mounted for the whole battle. `light` is the field's glow color. */
export interface SteadyProps {
  spec: AmbientSpec;
  light: string;
}

export type EffectEntry =
  | { kind: 'event'; Instance: ComponentType<InstanceProps>; maxAlive?: number }
  | { kind: 'steady'; Component: ComponentType<SteadyProps> };

/** Math.random as a plain function (the schedule helpers take any Rng, e.g. a seeded one in tests). */
export const rnd = () => Math.random();
