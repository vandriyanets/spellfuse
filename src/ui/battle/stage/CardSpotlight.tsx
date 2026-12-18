import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { HUMAN, type StageItem } from '../../store';
import { entryElement, entryTitle, entryVerb } from '../timeline/entryText';
import styles from './Spotlight.module.css';
import { SpotlightCards } from './SpotlightCards';
import labels from './SpotlightLabels.module.css';

/** A ring of sparks: 12 rays, 30° apart, every other one nudged 11° so the ring looks hand-drawn. */
const SPARK = { count: 12, stepDeg: 30, nudgeDeg: 11 } as const;
const SPARKS = Array.from({ length: SPARK.count }, (_, spark) => spark);
const sparkAngle = (spark: number): string => `${spark * SPARK.stepDeg + (spark % 2) * SPARK.nudgeDeg}deg`;

/** The card flips in from its owner's side, then slips away toward the history. */
const CARD_ENTER = { rotateYDeg: 110, scale: 0.35, risePx: 180 } as const;
const CARD_SPRING = { type: 'spring', stiffness: 170, damping: 17 } as const;
const SPOT_EXIT = { opacity: 0, x: 70, scale: 0.7, transition: { duration: 0.32, ease: 'easeIn' } } as const;

/**
 * A played card, big beside the board: it flips in from its owner's side over a burst of
 * element-colored light, holds so you can read it, then slips away toward the history.
 */
export function CardSpotlight({ item }: { item: StageItem }) {
  const { t } = useTranslation();
  const entry = item.entry;
  const mine = entry.player === HUMAN;
  return (
    <motion.div
      className={styles.spot}
      data-stage="card"
      data-side={mine ? 'me' : 'foe'}
      data-el={entryElement(entry)}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={SPOT_EXIT}
    >
      <div className={styles.rays} />
      <div className={styles.ring} />
      <div className={styles.ring} data-late="" />
      <div className={styles.sparks}>
        {SPARKS.map((spark) => (
          <i key={spark} style={{ ['--angle' as string]: sparkAngle(spark) }} />
        ))}
      </div>
      <motion.div
        className={styles.cards}
        initial={{
          rotateY: CARD_ENTER.rotateYDeg,
          scale: CARD_ENTER.scale,
          y: mine ? CARD_ENTER.risePx : -CARD_ENTER.risePx,
          opacity: 0,
        }}
        animate={{ rotateY: 0, scale: 1, y: 0, opacity: 1 }}
        transition={CARD_SPRING}
      >
        <SpotlightCards entry={entry} />
      </motion.div>
      <motion.div
        className={labels.label}
        initial={{ opacity: 0, y: 14, scaleX: 0.4 }}
        animate={{ opacity: 1, y: 0, scaleX: 1 }}
        transition={{ delay: 0.18, type: 'spring', stiffness: 300, damping: 24 }}
      >
        <span className={labels.who}>{mine ? t('history.stage.you') : t('history.stage.opponent')}</span>
        <span>{entryVerb(entry, t)}</span>
        <b>{entryTitle(entry, t)}</b>
      </motion.div>
      {entry.reaction && (
        <motion.div
          className={labels.reaction}
          initial={{ opacity: 0, scale: 2.2 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.32, type: 'spring', stiffness: 380, damping: 18 }}
        >
          {t('history.reaction', { reaction: entry.reaction })}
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
