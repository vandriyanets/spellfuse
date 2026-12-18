import { Crown } from 'lucide-react';
import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { ARENA_MAX_WINS, type ArenaRun } from '../../../../modes/arena';
import { CardArt } from '../../../components/card/CardArt';
import { RunLives } from '../../../components/run/RunLives';
import { RunTrail } from '../../../components/run/RunTrail';
import { flag } from '../../../kit';
import { db, useStore } from '../../../store';
import styles from './RunSummary.module.css';

/** The end of a run: your mage, how many wins it took home, and the whole road walked. */
export function RunSummary({ run }: { run: ArenaRun }) {
  const { t } = useTranslation();
  const best = useStore((state) => state.arenaBest);
  const hero = run.hero && db.heroes.get(run.hero.heroId);
  const champion = run.wins >= ARENA_MAX_WINS;
  const newBest = run.wins > 0 && run.wins >= best;
  return (
    <motion.section
      className={styles.summary}
      data-champion={flag(champion)}
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45 }}
    >
      <h2 className={styles.heading}>{champion ? t('arena.championRun') : t('arena.runOver')}</h2>
      <div className={styles.row}>
        {hero && (
          <div className={styles.portrait} data-el={hero.element}>
            {champion && <Crown className={styles.crown} aria-hidden />}
            <div className={styles.frame}>
              <CardArt
                className={styles.art}
                image={hero.art.image}
                name={hero.name}
                element={hero.element}
                size="hero"
              />
            </div>
          </div>
        )}
        <div className={styles.score}>
          <motion.span
            className={styles.wins}
            initial={{ scale: 2, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 240, damping: 14, delay: 0.3 }}
          >
            {run.wins}
          </motion.span>
          <span className={styles.label}>{t('arena.victories')}</span>
          {newBest && <span className={styles.best}>{t('arena.newBest')}</span>}
        </div>
      </div>
      {run.hero && <RunTrail run={run} heroId={run.hero.heroId} active={false} size="sm" />}
      <RunLives run={run} />
    </motion.section>
  );
}
