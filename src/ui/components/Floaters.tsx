import { AnimatePresence, motion } from 'motion/react';
import { useShallow } from 'zustand/react/shallow';
import type { TargetRef } from '../../engine/types';
import { useStore } from '../store';

const match = (a: TargetRef, b: TargetRef) =>
  a.kind === b.kind &&
  (a.kind === 'hero' ? a.player === (b as typeof a).player : a.uid === (b as typeof a).uid);

/** Damage/heal numbers floating up from a unit or hero. */
export function Floaters({ target }: { target: TargetRef }) {
  const items = useStore(useShallow((s) => s.floaters.filter((f) => match(f.ref, target))));
  return (
    <div className="floaters">
      <AnimatePresence>
        {items.map((f, i) => (
          <motion.div
            key={f.id}
            className={`floater ${f.kind}`}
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
