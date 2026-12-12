import { useTranslation } from 'react-i18next';
import { bucketOf } from '../../ai/deckbuilder';
import { db } from '../store';
import styles from './DeckSummary.module.css';

/** Mana curve plus a compact deck list. */
export function DeckSummary({ cards }: { cards: string[] }) {
  const { t } = useTranslation();
  const buckets = new Array(7).fill(0);
  const counts = new Map<string, number>();
  for (const id of cards) {
    counts.set(id, (counts.get(id) ?? 0) + 1);
    buckets[bucketOf(db.cards.get(id)!.cost)]++;
  }
  const max = Math.max(1, ...buckets);
  const list = [...counts]
    .map(([id, n]) => ({ def: db.cards.get(id)!, n }))
    .sort((a, b) => a.def.cost - b.def.cost || a.def.name.localeCompare(b.def.name));
  return (
    <div>
      <div className={styles.curve} role="img" aria-label={t('arena.curve')}>
        {buckets.map((n, i) => (
          <div key={i} className={styles.bar} style={{ height: `${(70 * n) / max}px` }}>
            <b>{n || ''}</b>
            <span>{i === 0 ? '0-1' : i === 6 ? '7+' : i + 1}</span>
          </div>
        ))}
      </div>
      <div className={styles.list}>
        {list.map(({ def, n }) => (
          <div key={def.id} className={styles.line} data-el={def.element}>
            <span className={styles.cost}>{def.cost}</span>
            <span className={styles.cardName}>{def.name}</span>
            {n > 1 && <b>×{n}</b>}
          </div>
        ))}
      </div>
    </div>
  );
}
