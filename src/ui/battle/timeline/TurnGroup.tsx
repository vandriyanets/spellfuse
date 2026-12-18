import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { roundOf } from '../../../engine';
import { MiniPortrait } from '../../components/MiniPortrait';
import { db, HUMAN, useStore } from '../../store';
import { EntryRow, type HoverFn } from './EntryRow';
import type { TurnGroup as Group } from './group';
import styles from './Timeline.module.css';

/**
 * One turn: a ribbon header (whose turn, which round) and the moves made in it. Your turns
 * lean right, the opponent's lean left, so the two sides read apart at a glance.
 */
export function TurnGroup({
  group,
  current,
  freshId,
  onHover,
}: {
  group: Group;
  current: boolean;
  freshId: number;
  onHover: HoverFn;
}) {
  const { t } = useTranslation();
  const mine = group.player === HUMAN;
  const heroId = useStore((state) => state.battle?.game.players[group.player].heroId);
  const hero = heroId ? db.heroes.get(heroId) : undefined;
  const round = roundOf(group.turn);
  const start = group.start;
  return (
    <section className={styles.group} data-side={mine ? 'me' : 'foe'} data-current={current ? '' : undefined}>
      <motion.button
        type="button"
        className={styles.header}
        initial={{ opacity: 0, scaleX: 0.3 }}
        animate={{ opacity: 1, scaleX: 1 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        onMouseEnter={(event) => start?.effects.length && onHover(start, event.currentTarget)}
        onMouseLeave={() => onHover(null)}
        onFocus={(event) => start?.effects.length && onHover(start, event.currentTarget)}
        onBlur={() => onHover(null)}
      >
        {hero && <MiniPortrait hero={hero} size={22} />}
        <span className={styles.headerText}>
          {mine ? t('history.yourTurn', { value: round }) : t('history.enemyTurn', { value: round })}
        </span>
        {current && <span className={styles.now}>{t('history.now')}</span>}
      </motion.button>
      <div className={styles.entries}>
        {group.entries.map((entry) => (
          <EntryRow key={entry.id} entry={entry} onHover={onHover} fresh={entry.id === freshId} />
        ))}
      </div>
    </section>
  );
}
