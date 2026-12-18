import { Heart, HeartCrack } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ARENA_MAX_LOSSES } from '../../../modes/arena';
import { flag } from '../../kit';
import styles from './RunLives.module.css';
import type { RunProgress } from './RunTrail';

/**
 * A run's lives as hearts; each loss cracks one, from the right. The broken heart names the
 * foe who broke it. `fresh` shakes and cracks the newest one (right after a loss).
 */
export function RunLives({ run, fresh }: { run: RunProgress; fresh?: boolean }) {
  const { t } = useTranslation();
  const lost = run.history.filter((match) => !match.won);
  const left = ARENA_MAX_LOSSES - run.losses;
  return (
    <div className={styles.lives} role="img" aria-label={`${t('arena.lives')}: ${left}/${ARENA_MAX_LOSSES}`}>
      <span className={styles.caption} aria-hidden>
        {t('arena.lives')}
      </span>
      {Array.from({ length: ARENA_MAX_LOSSES }, (_, heart) => {
        // Heart heart breaks with loss number ARENA_MAX_LOSSES - heart (the rightmost first).
        const loss = ARENA_MAX_LOSSES - 1 - heart;
        const broken = loss < run.losses;
        const foe = broken ? lost[loss] : undefined;
        return (
          <span
            key={heart}
            className={styles.heart}
            data-broken={flag(broken)}
            data-fresh={flag(fresh && loss === run.losses - 1)}
            title={foe ? t('arena.lostTo', { name: foe.opponent }) : undefined}
            aria-hidden
          >
            {broken ? <HeartCrack /> : <Heart />}
          </span>
        );
      })}
    </div>
  );
}
