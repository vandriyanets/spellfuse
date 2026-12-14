import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { HUMAN, type StageItem } from '../../store';
import { entryElement, entryTitle, entryVerb } from '../timeline/entryText';
import styles from './Spotlight.module.css';
import { SpotlightCards } from './SpotlightCards';
import labels from './SpotlightLabels.module.css';

const SPARKS = Array.from({ length: 12 }, (_, i) => i);

/**
 * A played card, big beside the board: it flips in from its owner's side over a burst of
 * element-colored light, holds so you can read it, then slips away toward the history.
 */
export function CardSpotlight({ item }: { item: StageItem }) {
  const { t } = useTranslation();
  const e = item.entry;
  const mine = e.player === HUMAN;
  return (
    <motion.div
      className={styles.spot}
      data-stage="card"
      data-side={mine ? 'me' : 'foe'}
      data-el={entryElement(e)}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, x: 70, scale: 0.7, transition: { duration: 0.32, ease: 'easeIn' } }}
    >
      <div className={styles.rays} />
      <div className={styles.ring} />
      <div className={styles.ring} data-late="" />
      <div className={styles.sparks}>
        {SPARKS.map((i) => (
          <i key={i} style={{ ['--a' as string]: `${i * 30 + (i % 2) * 11}deg` }} />
        ))}
      </div>
      <motion.div
        className={styles.cards}
        initial={{ rotateY: 110, scale: 0.35, y: mine ? 180 : -180, opacity: 0 }}
        animate={{ rotateY: 0, scale: 1, y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 170, damping: 17 }}
      >
        <SpotlightCards entry={e} />
      </motion.div>
      <motion.div
        className={labels.label}
        initial={{ opacity: 0, y: 14, scaleX: 0.4 }}
        animate={{ opacity: 1, y: 0, scaleX: 1 }}
        transition={{ delay: 0.18, type: 'spring', stiffness: 300, damping: 24 }}
      >
        <span className={labels.who}>{mine ? t('history.stage.you') : t('history.stage.opponent')}</span>
        <span>{entryVerb(e, t)}</span>
        <b>{entryTitle(e, t)}</b>
      </motion.div>
      {e.reaction && (
        <motion.div
          className={labels.reaction}
          initial={{ opacity: 0, scale: 2.2 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.32, type: 'spring', stiffness: 380, damping: 18 }}
        >
          {t('history.reaction', { reaction: e.reaction })}
        </motion.div>
      )}
      {item.stamp && (
        <motion.div
          className={labels.stamp}
          initial={{ opacity: 0, scale: 2.6, rotate: -24 }}
          animate={{ opacity: 1, scale: 1, rotate: -12 }}
          transition={{ delay: 0.45, type: 'spring', stiffness: 420, damping: 16 }}
        >
          {item.stamp}
        </motion.div>
      )}
    </motion.div>
  );
}
