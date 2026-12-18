import { useAnimate } from 'motion/react';
import { type CSSProperties, useEffect, useState } from 'react';
import { percent } from '../../../units';
import { inRange, pointIn } from '../schedule';
import { boardBus } from '../signals';
import styles from './effects.module.css';
import { rnd, type SteadyProps } from './types';

/** How a light flickers: each beat it moves to a random brightness and size, over a random time. */
const FLICKER = {
  opacity: { min: 0.55, max: 1 },
  scale: { min: 0.9, max: 1.1 },
  seconds: { min: 0.08, max: 0.6 },
} as const;

/** One light (torch, candle, kiln). Flickers to a new random level each beat, never repeating. */
function Light({ spec, light }: SteadyProps) {
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const [pos] = useState(() => pointIn(rnd, spec.area));
  const [flare, setFlare] = useState(0);
  useEffect(() => {
    let alive = true;
    const flicker = async () => {
      while (alive && scope.current) {
        await animate(
          scope.current,
          { opacity: inRange(rnd, FLICKER.opacity), scale: inRange(rnd, FLICKER.scale) },
          { duration: inRange(rnd, FLICKER.seconds), ease: 'easeInOut' },
        );
      }
    };
    void flicker();
    return () => {
      alive = false;
    };
  }, [animate, scope]);
  // Game moments (a new turn, a big hit) make it flare up.
  useEffect(
    () => boardBus.listen((signal) => spec.on?.includes(signal) && setFlare((flares) => flares + 1)),
    [spec.on],
  );
  const style = {
    left: percent(pos.x),
    top: percent(pos.y),
    '--light': spec.color ?? light,
    '--size': spec.scale ?? 1,
  } as CSSProperties;
  return (
    <div className={styles.lightAt} style={style}>
      <div ref={scope} className={styles.light} />
      {flare > 0 && <div key={flare} className={styles.flare} />}
    </div>
  );
}

/** Warm pools of light on the table, `count` of them inside `area`. */
export function Glow({ spec, light }: SteadyProps) {
  return (
    <>
      {Array.from({ length: spec.count ?? 1 }, (_, index) => (
        <Light key={index} spec={spec} light={light} />
      ))}
    </>
  );
}
