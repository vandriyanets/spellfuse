import { Heart, Skull, Zap } from 'lucide-react';
import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { type HistoryEntry, HUMAN } from '../../store';
import styles from './EntryRow.module.css';
import { entryElement, entryTitle, entryVerb } from './entryText';
import { summarize } from './group';
import { ENTRY_ICON } from './icons';
import { EntryThumbs } from './Thumb';

/** A new row slides in from its side and grows to full size. */
const ROW_ENTER = { slidePx: 46, scale: 0.85 } as const;

export type HoverFn = (entry: HistoryEntry | null, anchor?: HTMLElement) => void;

/** Small totals: damage dealt / taken, healing, units that fainted. */
function Chips({ entry }: { entry: HistoryEntry }) {
  const totals = summarize(entry);
  return (
    <span className={styles.chips}>
      {totals.dealt > 0 && (
        <span className={styles.chip} data-kind="dealt">
          <Zap size={10} />
          {totals.dealt}
        </span>
      )}
      {totals.taken > 0 && (
        <span className={styles.chip} data-kind="taken">
          <Zap size={10} />
          {totals.taken}
        </span>
      )}
      {totals.healed > 0 && (
        <span className={styles.chip} data-kind="heal">
          <Heart size={10} />
          {totals.healed}
        </span>
      )}
      {totals.theirDeaths + totals.ownDeaths > 0 && (
        <span className={styles.chip} data-kind="death">
          <Skull size={10} />
          {totals.theirDeaths + totals.ownDeaths}
        </span>
      )}
    </span>
  );
}

/** One action in the timeline. Hover or focus it to see the cards and every effect. */
export function EntryRow({
  entry,
  onHover,
  fresh,
}: {
  entry: HistoryEntry;
  onHover: HoverFn;
  fresh: boolean;
}) {
  const { t } = useTranslation();
  const mine = entry.player === HUMAN;
  const Icon = ENTRY_ICON[entry.kind];
  const verb = entryVerb(entry, t, true);
  return (
    <motion.button
      type="button"
      layout="position"
      className={styles.entry}
      data-history-entry=""
      data-side={mine ? 'me' : 'foe'}
      data-kind={entry.kind}
      data-fresh={fresh ? '' : undefined}
      data-el={entryElement(entry)}
      initial={{ opacity: 0, x: mine ? ROW_ENTER.slidePx : -ROW_ENTER.slidePx, scale: ROW_ENTER.scale }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 420, damping: 30 }}
      onMouseEnter={(event) => onHover(entry, event.currentTarget)}
      onMouseLeave={() => onHover(null)}
      onFocus={(event) => onHover(entry, event.currentTarget)}
      onBlur={() => onHover(null)}
    >
      <EntryThumbs entry={entry} />
      <span className={styles.text}>
        {verb && (
          <span className={styles.verb}>
            <Icon size={11} /> {verb}
          </span>
        )}
        <span className={styles.name}>{entryTitle(entry, t)}</span>
      </span>
      <Chips entry={entry} />
    </motion.button>
  );
}
