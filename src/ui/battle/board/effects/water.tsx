import { motion } from 'motion/react';
import { useState } from 'react';
import { between, pointIn } from '../schedule';
import { SPRITE } from '../sprites';
import styles from './effects.module.css';
import { type InstanceProps, rnd } from './types';

/** An expanding ring on the water. */
function Ring({
  delay = 0,
  size = 1,
  slow = false,
  onDone,
}: {
  delay?: number;
  size?: number;
  slow?: boolean;
  onDone?: () => void;
}) {
  return (
    <motion.span
      className={styles.ring}
      initial={{ scale: 0.1, opacity: 0.9 }}
      animate={{ scale: size, opacity: 0 }}
      transition={{ duration: slow ? 2.6 : 0.9, delay, ease: 'easeOut' }}
      onAnimationComplete={onDone}
    />
  );
}

/** A drop of water lands: a bead, a quick splash ring and a couple of tiny droplets. */
export function Drip({ spec, onDone }: InstanceProps) {
  const [p] = useState(() => pointIn(rnd, spec.area));
  return (
    <div className={styles.mover} style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%` }}>
      <motion.span
        className={styles.bead}
        initial={{ scale: 1.6, opacity: 0, y: -18 }}
        animate={{ scale: [1.6, 1, 0.3], opacity: [0, 1, 0], y: [-18, 0, 0] }}
        transition={{ duration: 0.45, times: [0, 0.6, 1], ease: 'easeIn' }}
      />
      <Ring delay={0.25} size={0.7} onDone={onDone} />
      {[-1, 1].map((dir) => (
        <motion.span
          key={dir}
          className={styles.droplet}
          initial={{ opacity: 0 }}
          animate={{ x: [0, dir * 9], y: [0, -8, 2], opacity: [0, 1, 0] }}
          transition={{ duration: 0.5, delay: 0.27 }}
        />
      ))}
    </div>
  );
}

/** Slow rings spreading on a pond, two or three at a time. */
export function Ripple({ spec, onDone }: InstanceProps) {
  const [p] = useState(() => ({
    ...pointIn(rnd, spec.area),
    n: rnd() < 0.5 ? 2 : 3,
    size: between(rnd, 1.2, 2.2),
  }));
  return (
    <div className={styles.mover} style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%` }}>
      {Array.from({ length: p.n }, (_, i) => (
        <Ring
          key={i}
          slow
          delay={i * 0.45}
          size={p.size * (1 - i * 0.2)}
          onDone={i === p.n - 1 ? onDone : undefined}
        />
      ))}
    </div>
  );
}

/** A fish leaps out of the water in an arc and splashes back in. */
export function Leaper({ spec, onDone }: InstanceProps) {
  const [p] = useState(() => ({
    ...pointIn(rnd, spec.area),
    dir: rnd() < 0.5 ? 1 : -1,
    reach: between(rnd, 6, 11),
    high: between(rnd, 5, 9),
    d: between(rnd, 0.8, 1.1),
  }));
  const [landed, setLanded] = useState(false);
  const Fish = SPRITE[spec.sprite ?? 'fish'];
  return (
    <div className={styles.mover} style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%` }}>
      <Ring size={0.8} />
      <motion.div
        className={styles.body}
        style={{ scaleX: p.dir }}
        initial={{ x: 0, y: 0, rotate: -40 * p.dir, opacity: 0 }}
        animate={{
          x: ['0cqw', `${(p.reach / 2) * p.dir}cqw`, `${p.reach * p.dir}cqw`],
          y: ['0cqh', `${-p.high}cqh`, '0cqh'],
          rotate: [-40 * p.dir, 0, 45 * p.dir],
          opacity: [0, 1, 1, 0],
        }}
        transition={{ duration: p.d, ease: 'easeInOut' }}
        onAnimationComplete={() => setLanded(true)}
      >
        <Fish color={spec.color} />
      </motion.div>
      {landed && (
        <div style={{ position: 'absolute', left: `${p.reach * p.dir}cqw` }}>
          <Ring size={1} onDone={onDone} />
        </div>
      )}
    </div>
  );
}
