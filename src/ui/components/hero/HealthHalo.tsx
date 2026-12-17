import { type CSSProperties, type RefObject, useEffect, useRef } from 'react';
import styles from './HealthHalo.module.css';
import { haloBeads, healthLevel } from './healthLevel';

const LIT = 'radial-gradient(circle at 35% 30%, var(--hi) 0 18%, var(--mid) 48%, var(--lo) 88%)';
const SPARK = 'rgb(255 244 220';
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
    if (!beads || before === lit || document.documentElement.dataset.motion === 'off') return;
    const lost = lit < before;
    const [from, to] = lost ? [lit, before] : [before, lit];
    for (let i = from; i < to; i++) {
      const step = lost ? to - 1 - i : i - from;
      (beads[i] as HTMLElement | undefined)?.animate?.(lost ? LOSE : GAIN, {
        duration: 560,
        delay: step * 45,
        easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)',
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
      {Array.from({ length: count }, (_, i) => {
        const a = (-2 * Math.PI * i) / count;
        const style = {
          '--x': Math.sin(a).toFixed(4),
          '--y': (-Math.cos(a)).toFixed(4),
          '--i': i,
        } as CSSProperties;
        return <i key={i} className={styles.bead} data-on={i < lit ? '' : undefined} style={style} />;
      })}
    </div>
  );
}
