import { AnimatePresence, motion } from 'motion/react';
import { useStore } from '../../store';
import { CardSpotlight } from './CardSpotlight';
import { SeasonSplash } from './SeasonSplash';
import styles from './Stage.module.css';
import { TurnSplash } from './TurnSplash';

/**
 * Spotlights over the table, one at a time: the turn-change splash, a new season, and every
 * card the opponent plays (plus your own spells), so nothing happens off-screen.
 */
export function Stage() {
  const item = useStore((s) => s.stage[0]);
  return (
    <div className={styles.stage} aria-hidden>
      <AnimatePresence>
        {item?.type === 'card' && (
          <motion.div
            key="dim"
            className={styles.dim}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {item &&
          (item.type === 'turn' ? (
            <TurnSplash key={item.id} entry={item.entry} />
          ) : item.type === 'season' ? (
            <SeasonSplash key={item.id} item={item} />
          ) : (
            <CardSpotlight key={item.id} item={item} />
          ))}
      </AnimatePresence>
    </div>
  );
}
