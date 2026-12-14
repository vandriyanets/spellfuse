import { AnimatePresence, motion } from 'motion/react';
import { type Ref, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { bucketOf } from '../../../ai/deckbuilder';
import { flag } from '../../kit';
import { db } from '../../store';
import styles from './DeckTray.module.css';

const LABELS = ['0-1', '2', '3', '4', '5', '6', '7+'];

/** The drafted deck: count, mana curve, type split and a card list that previews `preview`. */
export function DeckTray({
  picks,
  preview,
  ref,
}: {
  picks: string[];
  preview?: string | null;
  ref?: Ref<HTMLElement>;
}) {
  const { t } = useTranslation();
  const list = useRef<HTMLDivElement>(null);
  const all = preview ? [...picks, preview] : picks;
  const counts = new Map<string, number>();
  const buckets = new Array(7).fill(0);
  const types = { unit: 0, spell: 0, glyph: 0, weapon: 0 };
  for (const id of all) {
    const def = db.cards.get(id)!;
    counts.set(id, (counts.get(id) ?? 0) + 1);
    buckets[bucketOf(def.cost)]++;
    types[def.type]++;
  }
  const max = Math.max(4, ...buckets);
  const previewBucket = preview ? bucketOf(db.cards.get(preview)!.cost) : -1;
  const rows = [...counts]
    .map(([id, n]) => ({ def: db.cards.get(id)!, n }))
    .sort((a, b) => a.def.cost - b.def.cost || a.def.name.localeCompare(b.def.name));

  useEffect(() => {
    if (!preview) return;
    list.current?.querySelector('[data-preview]')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [preview]);

  return (
    <aside ref={ref} className={styles.tray}>
      <div className={styles.head}>
        <h3>{t('arena.yourDeck')}</h3>
        <span className={styles.total}>
          {picks.length}
          <small>/{db.rules.deckSize}</small>
        </span>
      </div>
      <div className={styles.curve} role="img" aria-label={t('arena.curve')}>
        {buckets.map((n, i) => (
          <div key={i} className={styles.bar} data-preview={flag(i === previewBucket)}>
            <b>{n || ''}</b>
            <div className={styles.fill} style={{ height: `${(100 * n) / max}%` }} />
            <span>{LABELS[i]}</span>
          </div>
        ))}
      </div>
      <div className={styles.split}>
        {t(types.weapon ? 'arena.splitWeapons' : 'arena.split', {
          u: types.unit,
          s: types.spell,
          g: types.glyph,
          w: types.weapon,
        })}
      </div>
      <div ref={list} className={styles.list}>
        {!rows.length && <p className={styles.empty}>{t('arena.emptyDeck')}</p>}
        <AnimatePresence initial={false}>
          {rows.map(({ def, n }) => {
            const ghost = preview === def.id && !picks.includes(def.id);
            return (
              <motion.div
                key={def.id}
                layout="position"
                className={styles.row}
                data-el={def.element}
                data-preview={flag(preview === def.id)}
                data-ghost={flag(ghost)}
                initial={{ opacity: 0, x: 28 }}
                animate={{ opacity: ghost ? 0.7 : 1, x: 0 }}
                exit={{ opacity: 0, x: 28, transition: { duration: 0.15 } }}
                transition={{ type: 'spring', stiffness: 380, damping: 32 }}
              >
                <span className={styles.cost}>{def.cost}</span>
                <span className={styles.name}>{def.name}</span>
                {n > 1 && (
                  <motion.b key={n} className={styles.n} initial={{ scale: 1.8 }} animate={{ scale: 1 }}>
                    ×{n}
                  </motion.b>
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </aside>
  );
}
