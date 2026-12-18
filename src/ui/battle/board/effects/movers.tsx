import { motion } from 'motion/react';
import { type CSSProperties, useState } from 'react';
import { percent, toRadians } from '../../../units';
import { inRange, pointIn } from '../schedule';
import { SPRITE } from '../sprites';
import styles from './effects.module.css';
import { FLYER, OFF_LEFT_CQW, OFF_RIGHT_CQW, SCURRY, STREAK } from './moverRecipes';
import { type InstanceProps, rnd } from './types';

const coinFlip = (): boolean => rnd() < 1 / 2;

interface BodyProps extends InstanceProps {
  flip: boolean;
  scale: number;
  beat: number;
}

/** Mirrors and scales a sprite; `--beat` sets its wing / leg speed. */
function Body({ spec, flip, scale, beat }: BodyProps) {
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

/** The flyer's vertical wobble: up, down, up… drifting slowly over the crossing. */
function wavePath(waves: number, amplitude: number, drift: number): string[] {
  const points = waves * 2 + 1;
  return Array.from({ length: points }, (_, index) => {
    // Even points sit on the line; odd ones alternate up and down.
    const upward = Math.floor(index / 2) % 2 === 0;
    let wave = 0;
    if (index % 2) {
      wave = upward ? -amplitude : amplitude;
    }
    return `${wave + (drift * index) / (waves * 2)}cqh`;
  });
}

function flyerPath(spec: InstanceProps['spec']) {
  const fromLeft = coinFlip();
  const waves = Math.round(inRange(rnd, FLYER.waves));
  const fast = spec.sprite === 'bat' || spec.sprite === 'dragonfly';
  return {
    fromLeft,
    y: pointIn(rnd, spec.area).y,
    yPath: wavePath(waves, inRange(rnd, FLYER.amplitudeCqh), inRange(rnd, FLYER.driftCqh)),
    xPath: fromLeft
      ? [`${OFF_LEFT_CQW}cqw`, `${OFF_RIGHT_CQW}cqw`]
      : [`${OFF_RIGHT_CQW}cqw`, `${OFF_LEFT_CQW}cqw`],
    duration: inRange(rnd, fast ? FLYER.fastSeconds : FLYER.slowSeconds),
    scale: (spec.scale ?? 1) * inRange(rnd, FLYER.scale),
    beat: inRange(rnd, fast ? FLYER.fastBeatSeconds : FLYER.slowBeatSeconds),
  };
}

/** Crosses the table on a wavy line: bats, butterflies, moths, dragonflies. */
export function Flyer(props: InstanceProps) {
  const { spec, onDone } = props;
  const [path] = useState(() => flyerPath(spec));
  return (
    <motion.div
      className={styles.mover}
      style={{ top: percent(path.y) }}
      initial={{ x: path.xPath[0], y: 0 }}
      animate={{ x: path.xPath, y: path.yPath }}
      transition={{
        duration: path.duration,
        ease: 'linear',
        y: { duration: path.duration, ease: 'easeInOut' },
      }}
      onAnimationComplete={onDone}
    >
      <Body {...props} flip={!path.fromLeft} scale={path.scale} beat={path.beat} />
    </motion.div>
  );
}

/** Runs along a line, stops to sniff, runs on: a mouse along the middle of the table. */
export function Scurry(props: InstanceProps) {
  const { spec, onDone } = props;
  const [path] = useState(() => {
    const fromLeft = coinFlip();
    const stop = inRange(rnd, SCURRY.stopCqw);
    const start = fromLeft ? SCURRY.offLeftCqw : SCURRY.offRightCqw;
    const end = fromLeft ? SCURRY.offRightCqw : SCURRY.offLeftCqw;
    return {
      fromLeft,
      y: pointIn(rnd, spec.area).y,
      xPath: [start, stop, stop, end].map((x) => `${x}cqw`),
      duration: inRange(rnd, SCURRY.seconds),
    };
  });
  return (
    <motion.div
      className={styles.mover}
      style={{ top: percent(path.y) }}
      initial={{ x: path.xPath[0] }}
      animate={{ x: path.xPath }}
      transition={{
        duration: path.duration,
        times: [0, SCURRY.stopsAt, SCURRY.goesOnAt, 1],
        ease: 'easeInOut',
      }}
      onAnimationComplete={onDone}
    >
      <Body
        {...props}
        flip={!path.fromLeft}
        scale={(spec.scale ?? 1) * SCURRY.scale}
        beat={SCURRY.beatSeconds}
      />
    </motion.div>
  );
}

/** A shooting star: a bright head with a fading tail, gone in a second. */
export function Streak({ spec, onDone }: InstanceProps) {
  const [path] = useState(() => ({
    ...pointIn(rnd, spec.area),
    angle: inRange(rnd, STREAK.angleDeg) * (coinFlip() ? 1 : -1),
    length: inRange(rnd, STREAK.lengthCqw),
    duration: inRange(rnd, STREAK.seconds),
  }));
  const radians = toRadians(path.angle);
  const rightward = path.angle > 0;
  return (
    <div className={styles.mover} style={{ left: percent(path.x), top: percent(path.y) }}>
      <motion.div
        className={styles.streak}
        style={{ rotate: path.angle + (rightward ? 0 : STREAK.turnAroundDeg), scale: spec.scale ?? 1 }}
        initial={{ opacity: 0, x: 0, y: 0 }}
        animate={{
          opacity: [0, 1, 1, 0],
          x: `${Math.cos(radians) * path.length * (rightward ? 1 : -1)}cqw`,
          y: `${Math.abs(Math.sin(radians)) * path.length}cqw`,
        }}
        transition={{ duration: path.duration, ease: 'easeOut' }}
        onAnimationComplete={onDone}
      />
    </div>
  );
}
