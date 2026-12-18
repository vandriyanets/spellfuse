import { History } from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type HistoryEntry, useStore } from '../../store';
import { EntryPopover } from './EntryPopover';
import { groupByTurn } from './group';
import styles from './Timeline.module.css';
import { TurnGroup } from './TurnGroup';

const EMPTY: HistoryEntry[] = [];

/** Scrolled to within this distance of the bottom, the timeline keeps following new moves. */
const PINNED_WITHIN_PX = 40;

/** The battle history: one ribbon per turn, a row per move, full details on hover. */
export function Timeline() {
  const { t } = useTranslation();
  const history = useStore((state) => state.battle?.history ?? EMPTY);
  const over = useStore((state) => state.battle?.game.phase === 'over');
  const groups = useMemo(() => groupByTurn(history), [history]);
  const [hover, setHover] = useState<{ entry: HistoryEntry; rect: DOMRect } | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const last = history.at(-1);

  // Follow the newest move, unless the player scrolled back to read older turns.
  const pinned = useRef(true);
  useEffect(() => {
    const list = ref.current;
    if (list && last && pinned.current) {
      list.scrollTo({ top: list.scrollHeight, behavior: 'smooth' });
    }
  }, [last]);

  return (
    <div className={styles.wrap}>
      <div className={styles.title}>
        <History size={14} /> {t('history.title')}
      </div>
      <div
        className={styles.timeline}
        ref={ref}
        onScroll={(event) => {
          const list = event.currentTarget;
          pinned.current = list.scrollHeight - list.scrollTop - list.clientHeight < PINNED_WITHIN_PX;
        }}
        onMouseLeave={() => setHover(null)}
      >
        {!groups.length && <div className={styles.empty}>{t('history.empty')}</div>}
        {groups.map((group, index) => (
          <TurnGroup
            key={group.key}
            group={group}
            current={!over && index === groups.length - 1}
            freshId={last?.id ?? -1}
            onHover={(entry, anchor) =>
              setHover(entry && anchor ? { entry, rect: anchor.getBoundingClientRect() } : null)
            }
          />
        ))}
      </div>
      <AnimatePresence>
        {hover && <EntryPopover key={hover.entry.id} entry={hover.entry} anchor={hover.rect} />}
      </AnimatePresence>
    </div>
  );
}
