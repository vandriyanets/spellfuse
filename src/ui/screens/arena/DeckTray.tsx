import { AnimatePresence, motion } from 'motion/react';
import { type Ref, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { bucketOf, CURVE_TARGET } from '../../../ai/deckbuilder';
import { cardOf } from '../../../content/db';
import { flag } from '../../kit';
import { db } from '../../store';
import { percent } from '../../units';
import styles from './DeckTray.module.css';

/** One label per mana-curve bucket (see bucketOf). */
const LABELS = ['0-1', '2', '3', '4', '5', '6', '7+'];
/** Bars are scaled to at least this many cards, so a near-empty deck doesn't show full bars. */
const MIN_CURVE_SCALE = 4;
/** A previewed card that isn't in the deck yet shows faded. */
const GHOST_OPACITY = 0.7;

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
  const buckets = CURVE_TARGET.map(() => 0);
  const types = { unit: 0, spell: 0, glyph: 0, weapon: 0 };
  for (const id of all) {
    const def = cardOf(db, id);
    counts.set(id, (counts.get(id) ?? 0) + 1);
    const bucket = bucketOf(def.cost);
    buckets[bucket] = (buckets[bucket] ?? 0) + 1;
    types[def.type]++;
  }
  const max = Math.max(MIN_CURVE_SCALE, ...buckets);
  const previewBucket = preview ? bucketOf(cardOf(db, preview).cost) : -1;
  const rows = [...counts]
    .map(([id, copies]) => ({ def: cardOf(db, id), copies }))
    .sort((left, right) => left.def.cost - right.def.cost || left.def.name.localeCompare(right.def.name));

  useEffect(() => {
    if (!preview) {
      return;
    }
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
        {buckets.map((count, bucket) => (
          <div key={LABELS[bucket]} className={styles.bar} data-preview={flag(bucket === previewBucket)}>
            <b>{count || ''}</b>
            <div className={styles.fill} style={{ height: percent(count / max) }} />
            <span>{LABELS[bucket]}</span>
          </div>
        ))}
      </div>
      <div className={styles.split}>
        {t(types.weapon ? 'arena.splitWeapons' : 'arena.split', {
          units: types.unit,
          spells: types.spell,
          glyphs: types.glyph,
          weapons: types.weapon,
        })}
      </div>
      <div ref={list} className={styles.list}>
        {!rows.length && <p className={styles.empty}>{t('arena.emptyDeck')}</p>}
        <AnimatePresence initial={false}>
          {rows.map(({ def, copies }) => {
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
                animate={{ opacity: ghost ? GHOST_OPACITY : 1, x: 0 }}
                exit={{ opacity: 0, x: 28, transition: { duration: 0.15 } }}
                transition={{ type: 'spring', stiffness: 380, damping: 32 }}
              >
                <span className={styles.cost}>{def.cost}</span>
                <span className={styles.name}>{def.name}</span>
                {copies > 1 && (
                  <motion.b key={copies} className={styles.n} initial={{ scale: 1.8 }} animate={{ scale: 1 }}>
                    ×{copies}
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
