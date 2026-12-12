import { useTranslation } from 'react-i18next';
import { ARENA_MAX_LOSSES, ARENA_MAX_WINS } from '../../../modes/arena';
import { flag } from '../../kit';
import styles from './Arena.module.css';

/** Win and loss pips for the current run. */
export function RunRecord({ wins, losses }: { wins: number; losses: number }) {
  const { t } = useTranslation();
  return (
    <div className={styles.record} role="img" aria-label={t('arena.record', { w: wins, l: losses })}>
      {Array.from({ length: ARENA_MAX_WINS }, (_, i) => (
        <span key={`w${i}`} className={styles.pip} data-kind="win" data-on={flag(i < wins)} />
      ))}
      <span className={styles.gap} />
      {Array.from({ length: ARENA_MAX_LOSSES }, (_, i) => (
        <span key={`l${i}`} className={styles.pip} data-kind="loss" data-on={flag(i < losses)} />
      ))}
    </div>
  );
}

/** List of past opponents in a run. */
export function RunHistory({ history }: { history: { opponent: string; won: boolean }[] }) {
  if (!history.length) return null;
  return (
    <ul>
      {history.map((h, i) => (
        <li key={i}>
          {h.won ? '✔' : '✘'} {h.opponent}
        </li>
      ))}
    </ul>
  );
}
