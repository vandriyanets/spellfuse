import { Hexagon, Sunset } from 'lucide-react';
import { CardArt } from '../../components/card/CardArt';
import { db, type HistoryEntry } from '../../store';
import styles from './Thumb.module.css';

/** A small art tile for a card or hero. */
export function Thumb({ cardId, heroId, badge }: { cardId?: string; heroId?: string; badge?: boolean }) {
  const card = cardId ? db.cards.get(cardId) : undefined;
  const hero = heroId ? db.heroes.get(heroId) : undefined;
  const def = card ?? hero;
  if (!def) {
    return null;
  }
  return (
    <span
      className={badge ? styles.badge : styles.thumb}
      data-el={def.element}
      data-hero={hero ? '' : undefined}
    >
      <CardArt image={def.art.image} name={def.name} element={def.element} size="unit" />
    </span>
  );
}

/**
 * The tiles for a row: both fused cards fanned, the hero for a power, a rune for a hidden glyph,
 * and a small badge for what an attack or infusion was aimed at.
 */
export function EntryThumbs({ entry }: { entry: HistoryEntry }) {
  if (entry.kind === 'power') {
    return <Thumb heroId={entry.heroId} />;
  }
  if (!entry.cards.length) {
    return (
      <span className={styles.thumb} data-hidden="">
        {entry.kind === 'dusk' ? <Sunset size={18} /> : <Hexagon size={18} />}
      </span>
    );
  }
  const target = entry.target;
  return (
    <span className={styles.thumbs} data-count={entry.cards.length}>
      {entry.cards.slice(0, 2).map((id, index) => (
        <Thumb key={`${id}-${index}`} cardId={id} />
      ))}
      {target && (target.cardId || target.heroId) && (
        <Thumb cardId={target.cardId} heroId={target.heroId} badge />
      )}
    </span>
  );
}
