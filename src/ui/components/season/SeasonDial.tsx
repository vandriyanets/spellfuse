import { useEffect, useId, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { SEASONS, type Season } from '../../../content/schema';
import type { SeasonState } from '../../../engine/types';
import { db } from '../../store';
import { artUrl } from '../card/CardArt';
import styles from './SeasonDial.module.css';
import { SeasonEmblem } from './SeasonEmblem';
import { SeasonTip } from './SeasonTip';
import { seasonArt, seasonField, seasonName } from './seasonInfo';

/** Turns the wheel always forward: returns the angle (deg) that puts `season` at the top. */
function useWheelAngle(season: Season) {
  const last = useRef({ season, angle: -90 * SEASONS.indexOf(season) });
  if (last.current.season !== season) {
    const steps = (SEASONS.indexOf(season) - SEASONS.indexOf(last.current.season) + 4) % 4;
    last.current = { season, angle: last.current.angle - 90 * steps };
  }
  return last.current.angle;
}

/** Loads every season's paintings up front, so the splash and the hub never wait for them. */
function usePreloadSeasonArt() {
  useEffect(() => {
    for (const s of SEASONS)
      for (const img of [seasonArt(db, s), seasonField(db, s)]) new Image().src = artUrl(img);
  }, []);
}

/**
 * The Wheel of the Year beside Hazel's hero power: a carved dial painted with the four seasons whose
 * current one sits lit under the notch, its emblem in the hub, pips for the turns it has left, and the
 * four seasons' blessings and Gifts on hover.
 */
export function SeasonDial({ wheel, enemy }: { wheel: SeasonState; enemy?: boolean }) {
  const { t } = useTranslation();
  const tipId = useId();
  const angle = useWheelAngle(wheel.current);
  usePreloadSeasonArt();
  const left = t('season.turnsLeft', { count: wheel.turnsLeft });
  return (
    <div className={styles.wrap} data-side={enemy ? 'top' : 'bottom'} data-season={wheel.current}>
      <button
        type="button"
        className={styles.dial}
        data-testid={enemy ? undefined : 'season-dial'}
        aria-label={`${seasonName(wheel.current)}. ${left}`}
        aria-describedby={tipId}
      >
        <div className={styles.wheel} style={{ rotate: `${angle}deg` }}>
          {SEASONS.map((s, i) => (
            <span
              key={s}
              className={styles.quarter}
              data-season={s}
              style={{ rotate: `${90 * i}deg`, backgroundImage: `url("${artUrl(seasonField(db, s))}")` }}
            />
          ))}
        </div>
        <span className={styles.shade} />
        <span className={styles.notch} />
        <SeasonEmblem season={wheel.current} className={styles.hub} />
      </button>
      <span className={styles.pips} aria-hidden>
        {Array.from({ length: db.seasons.length }, (_, i) => (
          <i key={i} data-on={i < wheel.turnsLeft ? '' : undefined} />
        ))}
      </span>
      <span className={styles.name}>{seasonName(wheel.current)}</span>
      <SeasonTip id={tipId} wheel={wheel} />
    </div>
  );
}
