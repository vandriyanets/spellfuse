import { useTranslation } from 'react-i18next';
import type { CardDef } from '../../../content/schema';
import { cardRulesText } from '../../../content/text';
import { db } from '../../store';
import styles from './CardBody.module.css';
import { RulesText } from './RulesText';

/** Flavor text is smaller, so it counts for less of the card's room. */
const FLAVOR_WEIGHT = 0.8;
/** Text longer than this many characters is set smaller (`long`), or smaller still (`xlong`). */
const LONG_TEXT = 75;
const EXTRA_LONG_TEXT = 120;

function textFit(length: number): 'long' | 'xlong' | undefined {
  if (length > EXTRA_LONG_TEXT) {
    return 'xlong';
  }
  return length > LONG_TEXT ? 'long' : undefined;
}

/** Name, rarity + type line, and the rules text (shrunk to fit long texts). */
export function CardBody({ def, flavor }: { def: CardDef; flavor?: boolean }) {
  const { t } = useTranslation();
  const lines = cardRulesText(db, def);
  const length = lines.join(' ').length + (flavor ? def.flavor.length * FLAVOR_WEIGHT : 0);
  const fit = textFit(length);
  return (
    <>
      <div className={styles.name}>{def.name}</div>
      <div className={styles.typeline}>
        <span className={styles.rarity} data-rarity={def.rarity} title={t(`rules:rarity.${def.rarity}`)} />
        {t(`rules:type.${def.type}`)} · {t(`rules:element.${def.element}`)}
      </div>
      <div className={styles.text} data-fit={fit}>
        <RulesText lines={lines} />
        {flavor && def.flavor && <div className={styles.flavor}>{def.flavor}</div>}
      </div>
    </>
  );
}
