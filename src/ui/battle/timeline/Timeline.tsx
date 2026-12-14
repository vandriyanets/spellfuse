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

/** The battle history: one ribbon per turn, a row per move, full details on hover. */
export function Timeline() {
  const { t } = useTranslation();
  const history = useStore((s) => s.battle?.history ?? EMPTY);
  const over = useStore((s) => s.battle?.game.phase === 'over');
  const groups = useMemo(() => groupByTurn(history), [history]);
  const [hover, setHover] = useState<{ entry: HistoryEntry; rect: DOMRect } | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const last = history.at(-1);

  // Follow the newest move, unless the player scrolled back to read older turns.
  const pinned = useRef(true);
  useEffect(() => {
    const el = ref.current;
    if (el && last && pinned.current) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [last]);

  return (
    <div className={styles.wrap}>
      <div className={styles.title}>
        <History size={14} /> {t('history.title')}
      </div>
      <div
        className={styles.timeline}
        ref={ref}
        onScroll={(e) => {
          const el = e.currentTarget;
          pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
        }}
        onMouseLeave={() => setHover(null)}
      >
        {!groups.length && <div className={styles.empty}>{t('history.empty')}</div>}
        {groups.map((g, i) => (
          <TurnGroup
            key={g.key}
            group={g}
            current={!over && i === groups.length - 1}
            freshId={last?.id ?? -1}
            onHover={(entry, el) =>
              setHover(entry && el ? { entry, rect: el.getBoundingClientRect() } : null)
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
