import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import styles from './Overlay.module.css';

/** A dimmed backdrop over the battle table with a centered panel. */
export function Overlay({ children, pop, testId }: { children: ReactNode; pop?: boolean; testId?: string }) {
  return (
    <div className={styles.overlay} data-testid={testId}>
      <motion.div
        className={styles.panel}
        initial={pop ? { scale: 0.8, opacity: 0 } : false}
        animate={{ scale: 1, opacity: 1 }}
      >
        {children}
      </motion.div>
    </div>
  );
}
