import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { SeasonEmblem } from '../../components/season/SeasonEmblem';
import { blessingText, seasonName } from '../../components/season/seasonInfo';
import { db, HUMAN, type StageItem } from '../../store';
import styles from './SeasonSplash.module.css';

/**
 * A new season: its emblem blooms in the middle of the table with the season's name, and the
 * keeper's blessing for it underneath (yours) or whose wheel turned (the opponent's).
 */
export function SeasonSplash({ item }: { item: StageItem }) {
  const { t } = useTranslation();
  const season = item.season;
  const mine = item.entry.player === HUMAN;
  const hero = db.heroes.get(item.entry.heroId ?? '') ?? db.heroList.find((keeper) => keeper.keepsSeasons);
  if (!season) {
    return null;
  }
  return (
    <div className={styles.splash} data-stage="season" data-season={season}>
      <motion.div
        className={styles.glow}
        initial={{ scale: 0.4, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 1.3, opacity: 0, transition: { duration: 0.35 } }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
      />
      <motion.div
        className={styles.content}
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: -16, opacity: 0, transition: { duration: 0.25, ease: 'easeIn' } }}
        transition={{ delay: 0.08, type: 'spring', stiffness: 240, damping: 20 }}
      >
        <motion.span
          className={styles.emblem}
          initial={{ rotate: -120, scale: 0.3 }}
          animate={{ rotate: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 180, damping: 14 }}
        >
          <SeasonEmblem season={season} />
        </motion.span>
        <div className={styles.title}>{seasonName(season)}</div>
        <div className={styles.sub}>
          {mine ? blessingText(db, season) : t('season.theirWheel', { name: hero?.name ?? '' })}
        </div>
      </motion.div>
    </div>
  );
}
