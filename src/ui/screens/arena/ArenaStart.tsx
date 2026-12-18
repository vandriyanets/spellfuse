import { Trophy } from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DIFFICULTIES, type Difficulty } from '../../../ai';
import { ARENA_MAX_LOSSES, ARENA_MAX_WINS, type ArenaRun } from '../../../modes/arena';
import { GameButton, Segmented } from '../../kit';
import { useStore } from '../../store';
import styles from './Arena.module.css';
import { RunSummary } from './hub/RunSummary';

const RISE = { initial: { opacity: 0, y: 24 }, animate: { opacity: 1, y: 0 } };

/** Start a new run (and show the result of the last one). */
export function ArenaStart({ finished }: { finished: ArenaRun | null }) {
  const { t } = useTranslation();
  const best = useStore((state) => state.arenaBest);
  const [difficulty, setDifficulty] = useState<Difficulty>('normal');
  return (
    <div className={styles.center}>
      {finished && <RunSummary run={finished} />}
      <motion.div className={styles.intro} {...RISE} transition={{ delay: 0.08 }}>
        <div className={styles.medal} aria-hidden>
          <Trophy size={38} />
        </div>
        <p>{t('arena.intro', { wins: ARENA_MAX_WINS, losses: ARENA_MAX_LOSSES })}</p>
        <p className={styles.best}>{t('arena.best', { value: best })}</p>
        <div className={styles.difficulty}>
          <Segmented
            label={t('quick.difficulty')}
            value={difficulty}
            onChange={setDifficulty}
            options={DIFFICULTIES.map((option) => ({
              value: option,
              label: t(`difficulty.${option}`),
            }))}
          />
        </div>
        <GameButton onClick={() => useStore.getState().arenaStart(difficulty)}>{t('arena.start')}</GameButton>
      </motion.div>
    </div>
  );
}
