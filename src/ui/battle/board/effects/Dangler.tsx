import { motion } from 'motion/react';
import { useState } from 'react';
import { between, pointIn } from '../schedule';
import { SPRITE } from '../sprites';
import styles from './effects.module.css';
import { type InstanceProps, rnd } from './types';

/**
 * Drops down on a silk thread from the top edge, hangs there a while (sways, twitches),
 * then climbs back up. Every drop has its own depth, pace and pause.
 */
export function Dangler({ spec, onDone }: InstanceProps) {
  const [p] = useState(() => {
    const { x, y } = pointIn(rnd, spec.area);
    const down = between(rnd, 1.2, 2.4);
    const hang = between(rnd, 1.5, 4.5);
    const up = between(rnd, 1.4, 2.6);
    const total = down + hang + up;
    // Sometimes it drops a little more halfway through the wait, as if deciding.
    const bob = rnd() < 0.4 ? between(rnd, 2, 5) : 0;
    return {
      x,
      drop: y * 100,
      bob,
      total,
      times: [0, down / total, (down + hang / 2) / total, (down + hang) / total, 1],
      scale: (spec.scale ?? 1) * between(rnd, 0.8, 1.15),
    };
  });
  const Spider = SPRITE[spec.sprite ?? 'spider'];
  return (
    <motion.div
      className={styles.mover}
      style={{ left: `${p.x * 100}%`, top: 0 }}
      initial={{ y: '-14cqh', rotate: 0 }}
      animate={{
        y: ['-14cqh', `${p.drop}cqh`, `${p.drop + p.bob}cqh`, `${p.drop + p.bob}cqh`, '-14cqh'],
        rotate: [0, 4, -5, 3, 0],
      }}
      transition={{ duration: p.total, times: p.times, ease: 'easeInOut' }}
      onAnimationComplete={onDone}
    >
      <span className={styles.thread} />
      <div className={styles.body} style={{ transform: `scale(${p.scale})` }}>
        <Spider color={spec.color} />
      </div>
    </motion.div>
  );
}
