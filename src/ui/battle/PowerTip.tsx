import { useTranslation } from 'react-i18next';
import { effectsText } from '../../content/text';
import type { PlayerState } from '../../engine/types';
import { CardArt } from '../components/card/CardArt';
import { db } from '../store';
import styles from './PowerTip.module.css';

export type PowerStatus = 'ready' | 'used' | 'noMana' | 'noTarget' | 'wait';

/** Name, cost, effect text and current status of a hero power. */
export function PowerTip({
  id,
  player,
  enemy,
  status,
}: {
  id: string;
  player: PlayerState;
  enemy?: boolean;
  status: PowerStatus | null;
}) {
  const { t } = useTranslation();
  const hero = db.heroes.get(player.heroId)!;
  const cost = db.rules.heroPowerCost;
  return (
    <div className={styles.tip} role="tooltip" id={id}>
      <div className={styles.head}>
        <CardArt
          className={styles.emblem}
          image={hero.power.art.image}
          name={hero.power.name}
          element={hero.element}
          size="unit"
        />
        <b>{hero.power.name}</b>
        <span className={styles.cost}>{cost}</span>
      </div>
      <div className={styles.kind}>
        {enemy ? t('battle.enemyPower') : t('battle.heroPower')} · {t('battle.oncePerTurn')}
      </div>
      <p>{effectsText(db, hero.power.effects)}</p>
      {status && (
        <div className={styles.status} data-status={status}>
          {t(`battle.power_${status}`, { n: cost })}
        </div>
      )}
    </div>
  );
}
