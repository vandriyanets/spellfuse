import { AnimatePresence, motion } from 'motion/react';
import styles from './Toast.module.css';

/** A short message at the bottom of the screen; it springs up and fades out. */
export function Toast({ text }: { text: string | null }) {
  return (
    <AnimatePresence>
      {text && (
        <motion.div
          key={text}
          className={styles.toast}
          role="status"
          initial={{ opacity: 0, y: 24, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, transition: { duration: 0.18 } }}
          transition={{ type: 'spring', stiffness: 420, damping: 26 }}
        >
          {text}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
