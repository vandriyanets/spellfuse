import clsx from 'clsx';
import { motion, useMotionTemplate, useMotionValue, useSpring, useTransform } from 'motion/react';
import { type PointerEvent, type ReactNode, useState } from 'react';
import type { Element } from '../../content/schema';
import { reducedMotion, useStore } from '../store';
import styles from './TiltCard.module.css';

const FOLLOW = { stiffness: 260, damping: 22, mass: 0.6 };
const LIFT = { type: 'spring', stiffness: 320, damping: 24 } as const;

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
  onHoverChange?: (on: boolean) => void;
  className?: string;
  children: ReactNode;
}) {
  const still = useStore((s) => reducedMotion(s.settings));
  const [active, setActive] = useState(false);
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const sx = useSpring(px, FOLLOW);
  const sy = useSpring(py, FOLLOW);
  const rotateY = useTransform(sx, [0, 1], [-max, max]);
  const rotateX = useTransform(sy, [0, 1], [max, -max]);
  const gx = useTransform(sx, (v) => `${v * 100}%`);
  const gy = useTransform(sy, (v) => `${v * 100}%`);
  const sheen = useMotionTemplate`radial-gradient(circle at ${gx} ${gy}, rgb(255 255 255 / 0.55), rgb(255 255 255 / 0) 58%)`;

  const on = lit || (active && !disabled);
  const toggle = (next: boolean) => {
    if (next === active) return;
    setActive(next);
    onHoverChange?.(next);
    if (!next) {
      px.set(0.5);
      py.set(0.5);
    }
  };
  const track = (e: PointerEvent<HTMLDivElement>) => {
    if (still || disabled) return;
    const r = e.currentTarget.getBoundingClientRect();
    px.set((e.clientX - r.left) / r.width);
    py.set((e.clientY - r.top) / r.height);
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
        data-active={on || undefined}
        style={still ? undefined : { rotateX, rotateY, transformPerspective: 1000 }}
        animate={on ? { y: -lift, scale: 1.05 } : { y: 0, scale: 1 }}
        transition={LIFT}
      >
        <div className={styles.glow} aria-hidden />
        {children}
        <motion.div className={styles.sheen} style={{ backgroundImage: sheen }} aria-hidden />
      </motion.div>
    </div>
  );
}
