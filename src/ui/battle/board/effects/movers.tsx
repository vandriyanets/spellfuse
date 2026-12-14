import { motion } from 'motion/react';
import { type CSSProperties, useState } from 'react';
import { between, pointIn } from '../schedule';
import { SPRITE } from '../sprites';
import styles from './effects.module.css';
import { type InstanceProps, rnd } from './types';

/** Mirrors and scales a sprite; `--beat` sets its wing / leg speed. */
function Body({ spec, flip, scale, beat }: InstanceProps & { flip: boolean; scale: number; beat: number }) {
  const Sprite = SPRITE[spec.sprite ?? 'bat'];
  return (
    <div
      className={styles.body}
      style={{ transform: `scale(${scale}) scaleX(${flip ? -1 : 1})`, '--beat': `${beat}s` } as CSSProperties}
    >
      <Sprite color={spec.color} />
    </div>
  );
}

/** Crosses the table on a wavy line: bats, butterflies, moths, dragonflies. */
export function Flyer(props: InstanceProps) {
  const { spec, onDone } = props;
  const [p] = useState(() => {
    const left = rnd() < 0.5;
    const { y } = pointIn(rnd, spec.area);
    const waves = Math.round(between(rnd, 2, 5));
    const amp = between(rnd, 2, 9);
    const drift = between(rnd, -18, 18);
    const ys = Array.from({ length: waves * 2 + 1 }, (_, i) => {
      const wave = i % 2 ? (i % 4 === 1 ? -amp : amp) : 0;
      return `${wave + (drift * i) / (waves * 2)}cqh`;
    });
    const fast = spec.sprite === 'bat' || spec.sprite === 'dragonfly';
    return {
      left,
      y,
      ys,
      xs: left ? ['-10cqw', '110cqw'] : ['110cqw', '-10cqw'],
      duration: fast ? between(rnd, 3, 6) : between(rnd, 6, 11),
      scale: (spec.scale ?? 1) * between(rnd, 0.75, 1.2),
      beat: fast ? between(rnd, 0.12, 0.2) : between(rnd, 0.22, 0.34),
    };
  });
  return (
    <motion.div
      className={styles.mover}
      style={{ top: `${p.y * 100}%` }}
      initial={{ x: p.xs[0], y: 0 }}
      animate={{ x: p.xs, y: p.ys }}
      transition={{ duration: p.duration, ease: 'linear', y: { duration: p.duration, ease: 'easeInOut' } }}
      onAnimationComplete={onDone}
    >
      <Body {...props} flip={!p.left} scale={p.scale} beat={p.beat} />
    </motion.div>
  );
}

/** Runs along a line, stops to sniff, runs on: a mouse along the middle of the table. */
export function Scurry(props: InstanceProps) {
  const { spec, onDone } = props;
  const [p] = useState(() => {
    const left = rnd() < 0.5;
    const stop = between(rnd, 25, 75);
    const a = left ? -8 : 108;
    const b = left ? 108 : -8;
    return {
      left,
      y: pointIn(rnd, spec.area).y,
      xs: [a, stop, stop, b].map((x) => `${x}cqw`),
      d: between(rnd, 5, 8),
    };
  });
  return (
    <motion.div
      className={styles.mover}
      style={{ top: `${p.y * 100}%` }}
      initial={{ x: p.xs[0] }}
      animate={{ x: p.xs }}
      transition={{ duration: p.d, times: [0, 0.35, 0.65, 1], ease: 'easeInOut' }}
      onAnimationComplete={onDone}
    >
      <Body {...props} flip={!p.left} scale={(spec.scale ?? 1) * 0.9} beat={0.14} />
    </motion.div>
  );
}

/** A shooting star: a bright head with a fading tail, gone in a second. */
export function Streak({ spec, onDone }: InstanceProps) {
  const [p] = useState(() => ({
    ...pointIn(rnd, spec.area),
    angle: between(rnd, 15, 40) * (rnd() < 0.5 ? 1 : -1),
    length: between(rnd, 18, 32),
    d: between(rnd, 0.7, 1.3),
  }));
  const rad = (p.angle * Math.PI) / 180;
  return (
    <div className={styles.mover} style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%` }}>
      <motion.div
        className={styles.streak}
        style={{ rotate: p.angle + (p.angle > 0 ? 0 : 180), scale: spec.scale ?? 1 }}
        initial={{ opacity: 0, x: 0, y: 0 }}
        animate={{
          opacity: [0, 1, 1, 0],
          x: `${Math.cos(rad) * p.length * (p.angle > 0 ? 1 : -1)}cqw`,
          y: `${Math.abs(Math.sin(rad)) * p.length}cqw`,
        }}
        transition={{ duration: p.d, ease: 'easeOut' }}
        onAnimationComplete={onDone}
      />
    </div>
  );
}
