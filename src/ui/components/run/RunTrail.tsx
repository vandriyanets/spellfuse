import { Crown, Flame } from 'lucide-react';
import type { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { ARENA_MAX_WINS, type ArenaRun } from '../../../modes/arena';
import { flag } from '../../kit';
import { db } from '../../store';
import { CardArt } from '../card/CardArt';
import styles from './RunTrail.module.css';

export type RunProgress = Pick<ArenaRun, 'wins' | 'losses' | 'history'>;

/** From this win on, opponents get harder (see nextOpponent: the last two matches). */
const TOUGH_FROM = ARENA_MAX_WINS - 1;
/** Stops on the path: your mage, one stone per win, the crown. */
const STOPS = ARENA_MAX_WINS + 2;

const Portrait = ({ heroId }: { heroId: string }) => {
  const hero = db.heroes.get(heroId);
  return hero ? (
    <CardArt
      className={styles.art}
      image={hero.art.image}
      name={hero.name}
      element={hero.element}
      size="unit"
    />
  ) : null;
};

/**
 * The run as a path from your mage to the champion's crown: each win lights a stone with
 * the beaten foe's portrait, the next stone glows, the last ones are marked as tougher.
 * `fresh` celebrates the newest win (the stone pops, the path grows to it).
 */
export function RunTrail({
  run,
  heroId,
  fresh,
  active = true,
  size = 'md',
}: {
  run: RunProgress;
  heroId: string;
  fresh?: boolean;
  /** The run goes on: the next stone glows. */
  active?: boolean;
  size?: 'sm' | 'md';
}) {
  const { t } = useTranslation();
  const beaten = run.history.filter((h) => h.won);
  const champion = run.wins >= ARENA_MAX_WINS;
  const at = (n: number) => n / (STOPS - 1);
  const style = {
    '--p': at(run.wins),
    '--p-from': at(fresh ? run.wins - 1 : run.wins),
  } as CSSProperties;
  return (
    <div className={styles.trail} data-size={size} data-fresh={flag(fresh)} style={style}>
      <span className={styles.track} aria-hidden />
      <span className={styles.lit} aria-hidden />
      <ol className={styles.stops} aria-label={t('arena.record', { w: run.wins, l: run.losses })}>
        <li className={styles.stop} data-state="start" data-el={db.heroes.get(heroId)?.element}>
          <span className={styles.stone}>
            <Portrait heroId={heroId} />
          </span>
        </li>
        {Array.from({ length: ARENA_MAX_WINS }, (_, i) => {
          const n = i + 1;
          const foe = beaten[i];
          const state = n <= run.wins ? 'won' : n === run.wins + 1 && active ? 'next' : 'ahead';
          const tough = n >= TOUGH_FROM;
          return (
            <li
              key={n}
              className={styles.stop}
              data-state={state}
              data-fresh={flag(fresh && n === run.wins)}
              title={foe ? t('arena.beat', { name: foe.opponent }) : tough ? t('arena.toughFoes') : undefined}
            >
              <span className={styles.stone}>
                {foe ? <Portrait heroId={foe.heroId} /> : <span className={styles.num}>{n}</span>}
              </span>
              {tough && state !== 'won' && <Flame className={styles.flame} aria-hidden />}
            </li>
          );
        })}
        <li
          className={styles.stop}
          data-state={champion ? 'won' : 'ahead'}
          data-crown
          data-fresh={flag(fresh && champion)}
          title={t('arena.champion')}
        >
          <span className={styles.stone}>
            <Crown className={styles.crown} aria-hidden />
          </span>
        </li>
      </ol>
    </div>
  );
}
