import { useTranslation } from 'react-i18next';
import { SEASONS } from '../../../content/schema';
import type { SeasonState } from '../../../engine/types';
import { db } from '../../store';
import { SeasonEmblem } from './SeasonEmblem';
import styles from './SeasonTip.module.css';
import { blessingText, giftText, seasonName } from './seasonInfo';

/** The dial's hover card: when the wheel turns next, and all four seasons with the current one lit. */
export function SeasonTip({ id, wheel }: { id: string; wheel: SeasonState }) {
  const { t } = useTranslation();
  return (
    <div className={styles.tip} role="tooltip" id={id}>
      <b className={styles.title}>{t('season.title')}</b>
      <div className={styles.left}>{t('season.turnsLeft', { count: wheel.turnsLeft })}</div>
      {SEASONS.map((season) => {
        const gift = giftText(db, season);
        return (
          <div
            key={season}
            className={styles.row}
            data-season={season}
            data-now={season === wheel.current ? '' : undefined}
          >
            <span className={styles.rowIcon}>
              <SeasonEmblem season={season} />
            </span>
            <div>
              <b>{seasonName(season)}</b> {blessingText(db, season)}
              <div className={styles.gift}>
                {t('season.gift')} <b>{gift.name}</b>: {gift.text}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
