import { useTranslation } from 'react-i18next';
import type { HeroDef, SecondaryElement } from '../../../content/schema';
import { effectsText } from '../../../content/text';
import { CardArt } from '../../components/card/CardArt';
import { ElementIcon } from '../../components/card/ElementIcon';
import { db } from '../../store';
import styles from './HeroCard.module.css';

/** A tall mage card: portrait, element pair, name, title, hero power and flavor. */
export function HeroCard({
  hero,
  secondary,
  onClick,
}: {
  hero: HeroDef;
  secondary: SecondaryElement;
  onClick: () => void;
}) {
  const { t } = useTranslation();
  return (
    <button type="button" className={styles.card} data-pick data-el={hero.element} onClick={onClick}>
      <div className={styles.art}>
        <CardArt
          className={styles.img}
          image={hero.art.image}
          name={hero.name}
          element={hero.element}
          size="hero"
        />
        <div className={styles.elements}>
          {[hero.element, secondary].map((element) => (
            <span
              key={element}
              className={styles.gem}
              data-element={element}
              title={t(`rules:element.${element}`)}
            >
              <ElementIcon element={element} size="1.1em" />
            </span>
          ))}
        </div>
      </div>
      <div className={styles.body}>
        <h3 className={styles.name}>{hero.name}</h3>
        <div className={styles.title}>{hero.title}</div>
        <div className={styles.pair}>
          {t(`rules:element.${hero.element}`)} + {t(`rules:element.${secondary}`)}
        </div>
        <div className={styles.power}>
          <span className={styles.cost}>{db.rules.heroPowerCost}</span>
          <div>
            <div className={styles.powerName}>
              {hero.power.name} <small>{t('arena.heroPower')}</small>
            </div>
            <div className={styles.powerText}>{effectsText(db, hero.power.effects)}</div>
          </div>
        </div>
        <p className={styles.flavor}>{hero.flavor}</p>
      </div>
    </button>
  );
}
