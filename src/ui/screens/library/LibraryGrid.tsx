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
        ? db.heroList.map((hero) => (
            <PickButton
              key={hero.id}
              title={hero.name}
              sub={hero.power.name}
              element={hero.element}
              pressed={selected === hero.id}
              icon={<MiniPortrait hero={hero} size={104} large />}
              onClick={() => onSelect(hero.id)}
            />
          ))
        : cards.map((card) => (
            <div key={card.id} className={styles.cell}>
              <CardView
                def={card}
                size="sm"
                selected={selected === card.id}
                onClick={() => onSelect(card.id)}
              />
              {hasArt(card.art.image) === false && (
                <span className={styles.noArt} title={t('library.noArt')}>
                  <ImageOff size={10} />
                </span>
              )}
            </div>
          ))}
    </div>
  );
}
