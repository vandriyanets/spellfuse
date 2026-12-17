import { ImageOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { CardDef } from '../../../content/schema';
import { CardView } from '../../components/card/CardView';
import { MiniPortrait } from '../../components/MiniPortrait';
import { PickButton } from '../../components/PickButton';
import { db } from '../../store';
import styles from './Library.module.css';

/** The heroes, or the filtered cards with a "no art yet" mark. Cells fade in as they appear. */
export function LibraryGrid({
  heroes,
  cards,
  selected,
  onSelect,
  hasArt,
}: {
  heroes: boolean;
  cards: CardDef[];
  selected: string;
  onSelect: (id: string) => void;
  hasArt: (image: string) => boolean | undefined;
}) {
  const { t } = useTranslation();
  return (
    <div className={heroes ? styles.heroGrid : styles.grid} data-stagger>
      {heroes
        ? db.heroList.map((h) => (
            <PickButton
              key={h.id}
              title={h.name}
              sub={h.power.name}
              element={h.element}
              pressed={selected === h.id}
              icon={<MiniPortrait hero={h} size={104} large />}
              onClick={() => onSelect(h.id)}
            />
          ))
        : cards.map((c) => (
            <div key={c.id} className={styles.cell}>
              <CardView def={c} size="sm" selected={selected === c.id} onClick={() => onSelect(c.id)} />
              {hasArt(c.art.image) === false && (
                <span className={styles.noArt} title={t('library.noArt')}>
                  <ImageOff size={10} />
                </span>
              )}
            </div>
          ))}
    </div>
  );
}
