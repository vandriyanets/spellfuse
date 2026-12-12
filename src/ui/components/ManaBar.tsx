import clsx from 'clsx';
import { useTranslation } from 'react-i18next';
import type { PlayerState } from '../../engine/types';
import { db } from '../store';

export function ManaBar({ player }: { player: PlayerState }) {
  const { t } = useTranslation();
  const max = db.rules.maxMana;
  const crystals = Array.from({ length: max }, (_, i) => {
    if (i < player.mana) return 'full';
    if (i < player.maxMana - player.locked && i < player.maxMana) return 'empty';
    if (i < player.maxMana) return 'locked';
    return 'none';
  });
  return (
    <div className="mana" role="img" aria-label={t('battle.mana', { n: player.mana, max: player.maxMana })}>
      {crystals.map((c, i) =>
        c === 'none' ? null : (
          <span key={i} className={clsx('crystal', c === 'full' && 'full', c === 'locked' && 'locked')} />
        ),
      )}
      <span className="label">
        {player.mana}/{player.maxMana}
        {player.lockNext > 0 && ` · ${t('battle.lockNext', { n: player.lockNext })}`}
      </span>
    </div>
  );
}
