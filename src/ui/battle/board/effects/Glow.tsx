import { useAnimate } from 'motion/react';
import { type CSSProperties, useEffect, useState } from 'react';
import { between, pointIn } from '../schedule';
import { boardBus } from '../signals';
import styles from './effects.module.css';
import { rnd, type SteadyProps } from './types';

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
          { opacity: between(rnd, 0.55, 1), scale: between(rnd, 0.9, 1.1) },
          { duration: between(rnd, 0.08, 0.6), ease: 'easeInOut' },
        );
      }
    };
    void flicker();
    return () => {
      alive = false;
    };
  }, [animate, scope]);
  // Game moments (a new turn, a big hit) make it flare up.
  useEffect(() => boardBus.listen((s) => spec.on?.includes(s) && setFlare((n) => n + 1)), [spec.on]);
  const style = {
    left: `${pos.x * 100}%`,
    top: `${pos.y * 100}%`,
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
      {Array.from({ length: spec.count ?? 1 }, (_, i) => (
        <Light key={i} spec={spec} light={light} />
      ))}
    </>
  );
}
