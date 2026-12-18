import { AnimatePresence, motion } from 'motion/react';
import { useStore } from '../store';
import styles from './Banner.module.css';

/** Big announcement for fusions, ascensions, glyphs and counters. */
export function Banner() {
  const banner = useStore((state) => state.banner);
  return (
    <AnimatePresence>
      {banner && (
        <motion.div
          key={banner.id}
          className={styles.banner}
          data-el={banner.element}
          initial={{ opacity: 0, scale: 0.7 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 1.1 }}
        >
          <div className={styles.title}>{banner.title}</div>
          {banner.subtitle && <div>{banner.subtitle}</div>}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
