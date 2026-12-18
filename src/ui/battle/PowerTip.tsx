import { useTranslation } from 'react-i18next';
import { heroOf } from '../../content/db';
import { effectsText } from '../../content/text';
import type { PlayerState } from '../../engine/types';
import { CardArt } from '../components/card/CardArt';
import { giftText, nextSeason, seasonName } from '../components/season/seasonInfo';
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
  const hero = heroOf(db, player.heroId);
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
      {player.season && <NextGift season={nextSeason(player.season.current)} />}
      {status && (
        <div className={styles.status} data-status={status}>
          {t(`battle.power_${status}`, { value: cost })}
        </div>
      )}
    </div>
  );
}

/** For Turn the Page: which season comes next and the Gift it brings. */
function NextGift({ season }: { season: Parameters<typeof giftText>[1] }) {
  const { t } = useTranslation();
  const gift = giftText(db, season);
  return (
    <p className={styles.next} data-season={season}>
      {t('season.nextGift', { season: seasonName(season) })} <b>{gift.name}</b>: {gift.text}
    </p>
  );
}
