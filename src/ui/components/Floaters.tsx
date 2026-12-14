import { AnimatePresence, motion } from 'motion/react';
import { useShallow } from 'zustand/react/shallow';
import { sameRef } from '../../engine';
import type { TargetRef } from '../../engine/types';
import { useStore } from '../store';
import styles from './Floaters.module.css';

/** Damage/heal numbers floating up from a unit or hero, with an impact flash on a hit. */
export function Floaters({ target }: { target: TargetRef }) {
  const items = useStore(useShallow((s) => s.floaters.filter((f) => sameRef(f.ref, target))));
  const hit = items.find((f) => f.kind === 'damage');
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
        {items.map((f, i) => (
          <motion.div
            key={f.id}
            className={styles.floater}
            data-kind={f.kind}
            initial={{ opacity: 0, y: 10 + i * 18, scale: 0.6 }}
            animate={{ opacity: 1, y: -28 + i * 18, scale: 1 }}
            exit={{ opacity: 0, y: -50 }}
            transition={{ duration: 0.45 }}
          >
            {f.text}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
