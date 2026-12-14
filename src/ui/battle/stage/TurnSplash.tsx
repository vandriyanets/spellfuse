import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { MiniPortrait } from '../../components/MiniPortrait';
import { db, type HistoryEntry, HUMAN } from '../../store';
import styles from './TurnSplash.module.css';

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
        initial={{ scaleX: 0, opacity: 0.6 }}
        animate={{ scaleX: 1, opacity: 1 }}
        exit={{ scaleY: 0, opacity: 0, transition: { duration: 0.28, ease: 'easeIn' } }}
        transition={{ duration: 0.38, ease: [0.2, 0.8, 0.2, 1] }}
      />
      <motion.div
        className={styles.content}
        initial={{ x: from * 160, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        exit={{ x: -from * 160, opacity: 0, transition: { duration: 0.25, ease: 'easeIn' } }}
        transition={{ delay: 0.12, type: 'spring', stiffness: 260, damping: 22 }}
      >
        {hero && <MiniPortrait hero={hero} size={70} large />}
        <div>
          <div className={styles.title}>
            {mine ? t('history.stage.yourTurn') : t('history.stage.enemyTurn')}
          </div>
          <div className={styles.sub}>{t('history.stage.turnN', { n: Math.ceil(entry.turn / 2) })}</div>
        </div>
      </motion.div>
    </div>
  );
}
