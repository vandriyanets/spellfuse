import { motion } from 'motion/react';
import { useState } from 'react';
import { percent } from '../../../units';
import { inRange, pointIn } from '../schedule';
import { SPRITE } from '../sprites';
import styles from './effects.module.css';
import { type InstanceProps, rnd } from './types';
import { DRIP, LEAPER, RING, RIPPLE } from './waterRecipes';

const coinFlip = (): boolean => rnd() < 1 / 2;

interface RingProps {
  delay?: number;
  size?: number;
  slow?: boolean;
  onDone?: () => void;
}

/** An expanding ring on the water. */
function Ring({ delay = 0, size = 1, slow = false, onDone }: RingProps) {
  return (
    <motion.span
      className={styles.ring}
      initial={{ scale: RING.startScale, opacity: RING.startOpacity }}
      animate={{ scale: size, opacity: 0 }}
      transition={{ duration: slow ? RING.slowSeconds : RING.quickSeconds, delay, ease: 'easeOut' }}
      onAnimationComplete={onDone}
    />
  );
}

/** A drop of water lands: a bead, a quick splash ring and a couple of tiny droplets. */
export function Drip({ spec, onDone }: InstanceProps) {
  const [point] = useState(() => pointIn(rnd, spec.area));
  const { beadScale } = DRIP;
  return (
    <div className={styles.mover} style={{ left: percent(point.x), top: percent(point.y) }}>
      <motion.span
        className={styles.bead}
        initial={{ scale: beadScale.falling, opacity: 0, y: DRIP.fallFromPx }}
        animate={{
          scale: [beadScale.falling, beadScale.landed, beadScale.sinking],
          opacity: [0, 1, 0],
          y: [DRIP.fallFromPx, 0, 0],
        }}
        transition={{ duration: DRIP.beadSeconds, times: [0, DRIP.landsAt, 1], ease: 'easeIn' }}
      />
      <Ring delay={DRIP.ringDelay} size={DRIP.ringSize} onDone={onDone} />
      {[-1, 1].map((direction) => (
        <motion.span
          key={direction}
          className={styles.droplet}
          initial={{ opacity: 0 }}
          animate={{
            x: [0, direction * DRIP.dropletReachPx],
            y: [0, DRIP.dropletRisePx, DRIP.dropletSettlePx],
            opacity: [0, 1, 0],
          }}
          transition={{ duration: DRIP.dropletSeconds, delay: DRIP.dropletDelay }}
        />
      ))}
    </div>
  );
}

/** Slow rings spreading on a pond, two or three at a time. */
export function Ripple({ spec, onDone }: InstanceProps) {
  const [ripple] = useState(() => ({
    ...pointIn(rnd, spec.area),
    rings: coinFlip() ? RIPPLE.fewRings : RIPPLE.manyRings,
    size: inRange(rnd, RIPPLE.size),
  }));
  return (
    <div className={styles.mover} style={{ left: percent(ripple.x), top: percent(ripple.y) }}>
      {Array.from({ length: ripple.rings }, (_, ring) => (
        <Ring
          key={ring}
          slow
          delay={ring * RIPPLE.ringDelay}
          size={ripple.size * (1 - ring * RIPPLE.shrinkPerRing)}
          onDone={ring === ripple.rings - 1 ? onDone : undefined}
        />
      ))}
    </div>
  );
}

/** A fish leaps out of the water in an arc and splashes back in. */
export function Leaper({ spec, onDone }: InstanceProps) {
  const [leap] = useState(() => ({
    ...pointIn(rnd, spec.area),
    direction: coinFlip() ? 1 : -1,
    reach: inRange(rnd, LEAPER.reachCqw),
    height: inRange(rnd, LEAPER.heightCqh),
    duration: inRange(rnd, LEAPER.seconds),
  }));
  const [landed, setLanded] = useState(false);
  const Fish = SPRITE[spec.sprite ?? 'fish'];
  const { direction, reach } = leap;
  return (
    <div className={styles.mover} style={{ left: percent(leap.x), top: percent(leap.y) }}>
      <Ring size={LEAPER.splashSize} />
      <motion.div
        className={styles.body}
        style={{ scaleX: direction }}
        initial={{ x: 0, y: 0, rotate: LEAPER.leaveTiltDeg * direction, opacity: 0 }}
        animate={{
          x: ['0cqw', `${(reach / 2) * direction}cqw`, `${reach * direction}cqw`],
          y: ['0cqh', `${-leap.height}cqh`, '0cqh'],
          rotate: [LEAPER.leaveTiltDeg * direction, 0, LEAPER.diveTiltDeg * direction],
          opacity: [0, 1, 1, 0],
        }}
        transition={{ duration: leap.duration, ease: 'easeInOut' }}
        onAnimationComplete={() => setLanded(true)}
      >
        <Fish color={spec.color} />
      </motion.div>
      {landed && (
        <div className={styles.splash} style={{ left: `${reach * direction}cqw` }}>
          <Ring size={1} onDone={onDone} />
        </div>
      )}
    </div>
  );
}
