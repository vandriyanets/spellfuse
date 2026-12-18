import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { roundOf } from '../../../engine';
import { MiniPortrait } from '../../components/MiniPortrait';
import { EASE_SNAP } from '../../motion';
import { db, type HistoryEntry, HUMAN } from '../../store';
import styles from './TurnSplash.module.css';

/** The colored band sweeps in from the active side; the hero and caption slide in after it. */
const BAND = {
  startOpacity: 0.6,
  exit: { scaleY: 0, opacity: 0, transition: { duration: 0.28, ease: 'easeIn' } },
  transition: { duration: 0.38, ease: EASE_SNAP },
} as const;
const CONTENT = {
  slidePx: 160,
  exit: { duration: 0.25, ease: 'easeIn' },
  transition: { delay: 0.12, type: 'spring', stiffness: 260, damping: 22 },
} as const;

/** A ribbon that sweeps across the table when the turn passes: "Your turn" / "Opponent's turn". */
export function TurnSplash({ entry }: { entry: HistoryEntry }) {
  const { t } = useTranslation();
  const mine = entry.player === HUMAN;
  const hero = db.heroes.get(entry.heroId ?? '');
  const from = mine ? -1 : 1;
  return (
    <div className={styles.splash} data-stage="turn" data-side={mine ? 'me' : 'foe'}>
      <motion.div
        className={styles.band}
        style={{ originX: mine ? 0 : 1 }}
        initial={{ scaleX: 0, opacity: BAND.startOpacity }}
        animate={{ scaleX: 1, opacity: 1 }}
        exit={BAND.exit}
        transition={BAND.transition}
      />
      <motion.div
        className={styles.content}
        initial={{ x: from * CONTENT.slidePx, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        exit={{ x: -from * CONTENT.slidePx, opacity: 0, transition: CONTENT.exit }}
        transition={CONTENT.transition}
      >
        {hero && <MiniPortrait hero={hero} size={70} large />}
        <div>
          <div className={styles.title}>
            {mine ? t('history.stage.yourTurn') : t('history.stage.enemyTurn')}
          </div>
          <div className={styles.sub}>{t('history.stage.turnN', { value: roundOf(entry.turn) })}</div>
        </div>
      </motion.div>
    </div>
  );
}
