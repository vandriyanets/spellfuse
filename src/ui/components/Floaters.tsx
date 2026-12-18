import { AnimatePresence, motion } from 'motion/react';
import { useShallow } from 'zustand/react/shallow';
import { sameRef } from '../../engine';
import type { TargetRef } from '../../engine/types';
import { useStore } from '../store';
import styles from './Floaters.module.css';

/** Numbers rise from below the target and stack upward when several land at once (px). */
const FLOAT = { startPx: 10, risePx: -28, stackPx: 18, startScale: 0.6 } as const;
/** Damage/heal numbers floating up from a unit or hero, with an impact flash on a hit. */
export function Floaters({ target }: { target: TargetRef }) {
  const items = useStore(
    useShallow((state) => state.floaters.filter((floater) => sameRef(floater.ref, target))),
  );
  const hit = items.find((floater) => floater.kind === 'damage');
  return (
    <div className={styles.floaters} data-hit={hit ? '' : undefined}>
      <AnimatePresence>
        {hit && (
          <motion.div
            key={`burst-${hit.id}`}
            className={styles.burst}
            initial={{ opacity: 0.95, scale: 0.3 }}
            animate={{ opacity: 0, scale: 1.5 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.55, ease: 'easeOut' }}
          />
        )}
        {items.map((floater, index) => (
          <motion.div
            key={floater.id}
            className={styles.floater}
            data-kind={floater.kind}
            initial={{ opacity: 0, y: FLOAT.startPx + index * FLOAT.stackPx, scale: FLOAT.startScale }}
            animate={{ opacity: 1, y: FLOAT.risePx + index * FLOAT.stackPx, scale: 1 }}
            exit={{ opacity: 0, y: -50 }}
            transition={{ duration: 0.45 }}
          >
            {floater.text}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
