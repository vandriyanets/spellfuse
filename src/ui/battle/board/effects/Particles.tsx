import type { CSSProperties, SyntheticEvent } from 'react';
import { useState } from 'react';
import type { Sprite } from '../../../../content/schema';
import { between, pointIn } from '../schedule';
import { SPRITE } from '../sprites';
import styles from './particles.module.css';
import { rnd, type SteadyProps } from './types';

/** How each kind of particle moves (a keyframes name in particles.module.css) and its pace. */
const MOTION: Partial<Record<Sprite, { move: string; secs: [number, number] }>> = {
  ember: { move: 'rise', secs: [4, 9] },
  smoke: { move: 'billow', secs: [7, 12] },
  leaf: { move: 'fall', secs: [9, 16] },
  petal: { move: 'fall', secs: [11, 19] },
  snow: { move: 'fall', secs: [8, 14] },
  seed: { move: 'waft', secs: [14, 24] },
  firefly: { move: 'wander', secs: [7, 14] },
  mote: { move: 'wander', secs: [12, 22] },
};

const motionOf = (spec: SteadyProps['spec']) => MOTION[spec.sprite ?? 'mote'] ?? MOTION.mote!;

/** Fresh random place, path and pace for one particle, as inline styles. */
function randomVars(spec: SteadyProps['spec']): Record<string, string | number> {
  const m = motionOf(spec);
  const { x, y } = pointIn(rnd, spec.area);
  return {
    left: `${x * 100}%`,
    top: `${y * 100}%`,
    '--dx': `${between(rnd, -12, 12)}cqw`,
    '--dy': `${between(rnd, -10, 10)}cqh`,
    '--spin': `${between(rnd, -360, 360)}deg`,
    '--size': (spec.scale ?? 1) * between(rnd, 0.6, 1.3),
    '--dur': `${between(rnd, m.secs[0], m.secs[1])}s`,
    '--blink': `${between(rnd, 1.5, 4.5)}s`,
  };
}

/**
 * Many small things drifting at once: embers rising, leaves falling, fireflies wandering.
 * Each one has its own path and pace, and picks a new path whenever it starts over, so the
 * whole never settles into a visible loop.
 */
export function Particles({ spec }: SteadyProps) {
  const narrow = globalThis.matchMedia?.('(max-width: 700px)').matches;
  const count = Math.max(1, Math.round((spec.count ?? 8) * (narrow ? 0.5 : 1)));
  const [items] = useState(() =>
    Array.from({ length: count }, (_, i) => ({ id: i, vars: randomVars(spec), delay: -rnd() * 20 })),
  );
  const Sprite = SPRITE[spec.sprite ?? 'mote'];
  const repath = (e: SyntheticEvent<HTMLSpanElement>) => {
    if (e.target !== e.currentTarget) return;
    const el = e.currentTarget;
    for (const [k, v] of Object.entries(randomVars(spec))) el.style.setProperty(k, String(v));
  };
  return (
    <>
      {items.map((it) => (
        <span
          key={it.id}
          className={styles.particle}
          data-move={motionOf(spec).move}
          data-blink={spec.sprite === 'firefly' ? '' : undefined}
          style={{ ...it.vars, animationDelay: `${it.delay}s` } as CSSProperties}
          onAnimationIteration={repath}
        >
          <Sprite color={spec.color} />
        </span>
      ))}
    </>
  );
}
