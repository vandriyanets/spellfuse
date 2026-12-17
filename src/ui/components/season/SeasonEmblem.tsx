import clsx from 'clsx';
import { useState } from 'react';
import type { Season } from '../../../content/schema';
import { db } from '../../store';
import { artUrl } from '../card/CardArt';
import styles from './SeasonEmblem.module.css';
import { SEASON_ICON, seasonArt } from './seasonInfo';

/**
 * A season's painted emblem (content/seasons.json `art`), cropped to a circle and filling its parent.
 * Until the painting loads, or if it is missing, the season's line icon shows on its color instead.
 */
export function SeasonEmblem({ season, className }: { season: Season; className?: string }) {
  const src = artUrl(seasonArt(db, season));
  const [failed, setFailed] = useState<string>();
  const Icon = SEASON_ICON[season];
  return (
    <span className={clsx(styles.emblem, className)} data-season={season}>
      <Icon className={styles.icon} size="1em" strokeWidth={2.2} />
      {failed !== src && <img src={src} alt="" draggable={false} onError={() => setFailed(src)} />}
    </span>
  );
}
