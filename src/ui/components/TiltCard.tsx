import clsx from 'clsx';
import { motion, useMotionTemplate, useMotionValue, useSpring, useTransform } from 'motion/react';
import { type PointerEvent, type ReactNode, useState } from 'react';
import type { Element } from '../../content/schema';
import { reducedMotion, useStore } from '../store';
import { TILT_SHEEN } from '../styles/palette';
import { percent } from '../units';
import styles from './TiltCard.module.css';

const FOLLOW = { stiffness: 260, damping: 22, mass: 0.6 };
const LIFT = { type: 'spring', stiffness: 320, damping: 24 } as const;
/** The pointer's resting place: the middle of the card (positions run 0..1 across it). */
const CENTRE = 0.5;
const PERSPECTIVE_PX = 1000;
const RAISED_SCALE = 1.05;

/**
 * Wraps a card so it feels physical: it lifts toward the viewer, tilts after the pointer,
 * glows in its element color and catches a moving highlight. Keyboard focus lifts it too.
 * The pointer is tracked on a static outer box, so the tilt never feeds back into itself.
 */
export function TiltCard({
  element,
  max = 12,
  lift = 18,
  disabled,
  lit,
  onHoverChange,
  className,
  children,
}: {
  element?: Element;
  /** Max tilt in degrees. */
  max?: number;
  /** How far (px) the card rises on hover. */
  lift?: number;
  /** Stop reacting to the pointer (e.g. while a pick animates out). */
  disabled?: boolean;
  /** Force the raised, glowing look (e.g. the option just picked by keyboard). */
  lit?: boolean;
  onHoverChange?: (hovered: boolean) => void;
  className?: string;
  children: ReactNode;
}) {
  const still = useStore((state) => reducedMotion(state.settings));
  const [active, setActive] = useState(false);
  const pointerX = useMotionValue(CENTRE);
  const pointerY = useMotionValue(CENTRE);
  const springX = useSpring(pointerX, FOLLOW);
  const springY = useSpring(pointerY, FOLLOW);
  const rotateY = useTransform(springX, [0, 1], [-max, max]);
  const rotateX = useTransform(springY, [0, 1], [max, -max]);
  const glintX = useTransform(springX, percent);
  const glintY = useTransform(springY, percent);
  const sheen = useMotionTemplate`radial-gradient(circle at ${glintX} ${glintY}, ${TILT_SHEEN.core}, ${TILT_SHEEN.edge} 58%)`;

  const raised = lit || (active && !disabled);
  const toggle = (next: boolean) => {
    if (next === active) {
      return;
    }
    setActive(next);
    onHoverChange?.(next);
    if (!next) {
      pointerX.set(CENTRE);
      pointerY.set(CENTRE);
    }
  };
  const track = (event: PointerEvent<HTMLDivElement>) => {
    if (still || disabled) {
      return;
    }
    const bounds = event.currentTarget.getBoundingClientRect();
    pointerX.set((event.clientX - bounds.left) / bounds.width);
    pointerY.set((event.clientY - bounds.top) / bounds.height);
  };

  return (
    <div
      className={clsx(styles.slot, className)}
      data-tilt
      onPointerEnter={() => toggle(true)}
      onPointerLeave={() => toggle(false)}
      onPointerMove={track}
      onFocus={() => toggle(true)}
      onBlur={() => toggle(false)}
    >
      <motion.div
        className={styles.tilt}
        data-el={element}
        data-active={raised || undefined}
        style={still ? undefined : { rotateX, rotateY, transformPerspective: PERSPECTIVE_PX }}
        animate={raised ? { y: -lift, scale: RAISED_SCALE } : { y: 0, scale: 1 }}
        transition={LIFT}
      >
        <div className={styles.glow} aria-hidden />
        {children}
        <motion.div className={styles.sheen} style={{ backgroundImage: sheen }} aria-hidden />
      </motion.div>
    </div>
  );
}
