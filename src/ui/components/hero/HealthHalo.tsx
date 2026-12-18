import { type CSSProperties, type RefObject, useEffect, useRef } from 'react';
import { EASE_OUT_BACK } from '../../motion';
import { HALO_SPARK_RGB } from '../../styles/palette';
import styles from './HealthHalo.module.css';
import { haloBeads, healthLevel } from './healthLevel';

const LIT =
  'radial-gradient(circle at 35% 30%, var(--bead-light) 0 18%, var(--bead-mid) 48%, var(--bead-dark) 88%)';
const SPARK = `rgb(${HALO_SPARK_RGB}`;
/** Each changed pastille animates 45 ms after the last, over 560 ms. */
const BEAD_ANIMATION = { durationMs: 560, staggerMs: 45 } as const;
const EASING = `cubic-bezier(${EASE_OUT_BACK.join(', ')})`;
/** Pastille positions are written with four decimals. */
const POSITION_DECIMALS = 4;
/** A lost pastille swells, bursts in a ring of light and shrinks back into its empty socket. */
const LOSE: Keyframe[] = [
  { scale: 1, background: LIT, boxShadow: `0 0 0 0 ${SPARK} / 0.9)` },
  { scale: 1.7, background: LIT, filter: 'brightness(1.5)', offset: 0.3 },
  { scale: 0.4, opacity: 0.3, boxShadow: `0 0 0 10px ${SPARK} / 0)`, offset: 0.6 },
  { scale: 1, opacity: 1 },
];
/** A healed pastille pops in with a glow. */
const GAIN: Keyframe[] = [
  { scale: 0, opacity: 0 },
  { scale: 1.5, opacity: 1, boxShadow: `0 0 8px 3px ${SPARK} / 0.9)`, offset: 0.6 },
  { scale: 1 },
];

/** Animates the pastilles that just went out (from the end) or came back (in order). */
function useBeadChanges(ref: RefObject<HTMLDivElement | null>, lit: number) {
  const prev = useRef(lit);
  useEffect(() => {
    const before = prev.current;
    prev.current = lit;
    const beads = ref.current?.children;
    if (!beads || before === lit || document.documentElement.dataset.motion === 'off') {
      return;
    }
    const lost = lit < before;
    const [from, to] = lost ? [lit, before] : [before, lit];
    for (let bead = from; bead < to; bead++) {
      const step = lost ? to - 1 - bead : bead - from;
      (beads[bead] as HTMLElement | undefined)?.animate?.(lost ? LOSE : GAIN, {
        duration: BEAD_ANIMATION.durationMs,
        delay: step * BEAD_ANIMATION.staggerMs,
        easing: EASING,
        fill: 'backwards',
      });
    }
  }, [ref, lit]);
}

/**
 * The hero's Health as a halo of pastilles around the portrait, one per Health, filled from the top
 * going left. A glint runs around it; lost ones burst, healed ones pop in; under 10 it beats.
 */
export function HealthHalo({ health, max }: { health: number; max: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const { count, lit } = haloBeads(health, max);
  useBeadChanges(ref, lit);
  return (
    <div ref={ref} className={styles.halo} data-level={healthLevel(health)} aria-hidden>
      {Array.from({ length: count }, (_, bead) => {
        const angle = (-2 * Math.PI * bead) / count;
        const style = {
          '--x': Math.sin(angle).toFixed(POSITION_DECIMALS),
          '--y': (-Math.cos(angle)).toFixed(POSITION_DECIMALS),
          '--index': bead,
        } as CSSProperties;
        return <i key={bead} className={styles.bead} data-on={bead < lit ? '' : undefined} style={style} />;
      })}
    </div>
  );
}
