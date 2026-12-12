import { useTranslation } from 'react-i18next';
import type { PlayerState } from '../../engine/types';
import { db } from '../store';
import styles from './ManaBar.module.css';

/** Mana crystals: available, spent, and locked by Overcharge. */
export function ManaBar({ player }: { player: PlayerState }) {
  const { t } = useTranslation();
  const crystals = Array.from({ length: db.rules.maxMana }, (_, i) => {
    if (i < player.mana) return 'full';
    if (i < player.maxMana - player.locked && i < player.maxMana) return 'empty';
    if (i < player.maxMana) return 'locked';
    return null;
  });
  return (
    <div
      className={styles.mana}
      role="img"
      aria-label={t('battle.mana', { n: player.mana, max: player.maxMana })}
    >
      {crystals.map((c, i) => (c ? <span key={i} className={styles.crystal} data-state={c} /> : null))}
      <span className={styles.label}>
        {player.mana}/{player.maxMana}
        {player.lockNext > 0 && ` · ${t('battle.lockNext', { n: player.lockNext })}`}
      </span>
    </div>
  );
}
