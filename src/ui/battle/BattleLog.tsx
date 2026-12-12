import { useEffect, useMemo, useRef } from 'react';
import { AI, HUMAN, useStore } from '../store';
import styles from './Sidebar.module.css';

/** Scrolling list of what happened, newest at the bottom. */
export function BattleLog() {
  const log = useStore((s) => s.battle?.log ?? []);
  const ref = useRef<HTMLDivElement>(null);
  const items = useMemo(() => log.slice(-80), [log]);
  useEffect(() => {
    if (items.length) ref.current?.scrollTo({ top: ref.current.scrollHeight });
  }, [items]);
  return (
    <div className={styles.log} ref={ref} aria-live="polite">
      {items.map((l) => (
        <div key={l.id} data-who={l.player === HUMAN ? 'me' : l.player === AI ? 'ai' : undefined}>
          {l.text}
        </div>
      ))}
    </div>
  );
}
