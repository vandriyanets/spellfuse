import type { CSSProperties, SyntheticEvent } from 'react';
import { useState } from 'react';
import type { Sprite as SpriteName } from '../../../../content/schema';
import { PHONE_QUERY } from '../../../layout';
import { percent } from '../../../units';
import { inRange, pointIn, type Range } from '../schedule';
import { SPRITE } from '../sprites';
import styles from './particles.module.css';
import { rnd, type SteadyProps } from './types';

interface ParticleMotion {
  /** A keyframes name in particles.module.css. */
  move: string;
  /** Seconds per loop. */
  seconds: Range;
}

/** How each kind of particle moves and its pace. */
const MOTION: Partial<Record<SpriteName, ParticleMotion>> = {
  ember: { move: 'rise', seconds: { min: 4, max: 9 } },
  smoke: { move: 'billow', seconds: { min: 7, max: 12 } },
  leaf: { move: 'fall', seconds: { min: 9, max: 16 } },
  petal: { move: 'fall', seconds: { min: 11, max: 19 } },
  snow: { move: 'fall', seconds: { min: 8, max: 14 } },
  seed: { move: 'waft', seconds: { min: 14, max: 24 } },
  firefly: { move: 'wander', seconds: { min: 7, max: 14 } },
};
const DEFAULT_MOTION: ParticleMotion = { move: 'wander', seconds: { min: 12, max: 22 } };

/** Random ranges of one particle's path (container-query units: 100 = the table's size). */
const PATH = {
  driftCqw: { min: -12, max: 12 },
  driftCqh: { min: -10, max: 10 },
  spinDeg: { min: -360, max: 360 },
  size: { min: 0.6, max: 1.3 },
  /** Fireflies blink at their own pace. */
  blinkSeconds: { min: 1.5, max: 4.5 },
} satisfies Record<string, Range>;

const DEFAULT_COUNT = 8;
/** Phones get half the particles. */
const NARROW_SHARE = 0.5;
/** Particles start at a random point of their loop, up to this many seconds in. */
const MAX_START_OFFSET_SECONDS = 20;

const motionOf = (spec: SteadyProps['spec']): ParticleMotion =>
  MOTION[spec.sprite ?? 'mote'] ?? DEFAULT_MOTION;

/** Fresh random place, path and pace for one particle, as inline styles. */
function randomVars(spec: SteadyProps['spec']): Record<string, string | number> {
  const { x, y } = pointIn(rnd, spec.area);
  return {
    left: percent(x),
    top: percent(y),
    '--dx': `${inRange(rnd, PATH.driftCqw)}cqw`,
    '--dy': `${inRange(rnd, PATH.driftCqh)}cqh`,
    '--spin': `${inRange(rnd, PATH.spinDeg)}deg`,
    '--size': (spec.scale ?? 1) * inRange(rnd, PATH.size),
    '--dur': `${inRange(rnd, motionOf(spec).seconds)}s`,
    '--blink': `${inRange(rnd, PATH.blinkSeconds)}s`,
  };
}

/** Gives a particle a new path each time its animation starts over. */
function repath(spec: SteadyProps['spec'], event: SyntheticEvent<HTMLSpanElement>): void {
  if (event.target !== event.currentTarget) {
    return;
  }
  const particle = event.currentTarget;
  for (const [property, value] of Object.entries(randomVars(spec))) {
    particle.style.setProperty(property, String(value));
  }
}

/**
 * Many small things drifting at once: embers rising, leaves falling, fireflies wandering.
 * Each one has its own path and pace, and picks a new path whenever it starts over, so the
 * whole never settles into a visible loop.
 */
export function Particles({ spec }: SteadyProps) {
  const narrow = globalThis.matchMedia?.(PHONE_QUERY).matches;
  const count = Math.max(1, Math.round((spec.count ?? DEFAULT_COUNT) * (narrow ? NARROW_SHARE : 1)));
  const [particles] = useState(() =>
    Array.from({ length: count }, (_, index) => ({
      id: index,
      vars: randomVars(spec),
      delay: -rnd() * MAX_START_OFFSET_SECONDS,
    })),
  );
  const Sprite = SPRITE[spec.sprite ?? 'mote'];
  return (
    <>
      {particles.map((particle) => (
        <span
          key={particle.id}
          className={styles.particle}
          data-move={motionOf(spec).move}
          data-blink={spec.sprite === 'firefly' ? '' : undefined}
          style={{ ...particle.vars, animationDelay: `${particle.delay}s` } as CSSProperties}
          onAnimationIteration={(event) => repath(spec, event)}
        >
          <Sprite color={spec.color} />
        </span>
      ))}
    </>
  );
}
