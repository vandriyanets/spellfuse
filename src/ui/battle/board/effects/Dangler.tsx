import { motion } from 'motion/react';
import { useState } from 'react';
import { PERCENT, percent } from '../../../units';
import { inRange, pointIn } from '../schedule';
import { SPRITE } from '../sprites';
import styles from './effects.module.css';
import { type InstanceProps, rnd } from './types';

const DANGLER = {
  downSeconds: { min: 1.2, max: 2.4 },
  hangSeconds: { min: 1.5, max: 4.5 },
  upSeconds: { min: 1.4, max: 2.6 },
  /** Sometimes it drops a little more halfway through the wait, as if deciding. */
  bobChance: 0.4,
  bobCqh: { min: 2, max: 5 },
  scale: { min: 0.8, max: 1.15 },
  /** Hidden above the top edge before and after. */
  offTopCqh: -14,
  /** A little sway while it hangs (degrees). */
  sway: { out: 4, back: -5, settle: 3 },
} as const;

function danglerPath(spec: InstanceProps['spec']) {
  const { x, y } = pointIn(rnd, spec.area);
  const down = inRange(rnd, DANGLER.downSeconds);
  const hang = inRange(rnd, DANGLER.hangSeconds);
  const climb = inRange(rnd, DANGLER.upSeconds);
  const total = down + hang + climb;
  const bob = rnd() < DANGLER.bobChance ? inRange(rnd, DANGLER.bobCqh) : 0;
  return {
    x,
    drop: y * PERCENT,
    bob,
    total,
    times: [0, down / total, (down + hang / 2) / total, (down + hang) / total, 1],
    scale: (spec.scale ?? 1) * inRange(rnd, DANGLER.scale),
  };
}

/**
 * Drops down on a silk thread from the top edge, hangs there a while (sways, twitches),
 * then climbs back up. Every drop has its own depth, pace and pause.
 */
export function Dangler({ spec, onDone }: InstanceProps) {
  const [path] = useState(() => danglerPath(spec));
  const Spider = SPRITE[spec.sprite ?? 'spider'];
  const offTop = `${DANGLER.offTopCqh}cqh`;
  const lowest = `${path.drop + path.bob}cqh`;
  const { sway } = DANGLER;
  return (
    <motion.div
      className={styles.mover}
      style={{ left: percent(path.x), top: 0 }}
      initial={{ y: offTop, rotate: 0 }}
      animate={{
        y: [offTop, `${path.drop}cqh`, lowest, lowest, offTop],
        rotate: [0, sway.out, sway.back, sway.settle, 0],
      }}
      transition={{ duration: path.total, times: path.times, ease: 'easeInOut' }}
      onAnimationComplete={onDone}
    >
      <span className={styles.thread} />
      <div className={styles.body} style={{ transform: `scale(${path.scale})` }}>
        <Spider color={spec.color} />
      </div>
    </motion.div>
  );
}
