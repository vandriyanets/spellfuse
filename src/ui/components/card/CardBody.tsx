import { useTranslation } from 'react-i18next';
import type { CardDef } from '../../../content/schema';
import { cardRulesText } from '../../../content/text';
import { db } from '../../store';
import styles from './CardBody.module.css';
import { RulesText } from './RulesText';

/** Name, rarity + type line, and the rules text (shrunk to fit long texts). */
export function CardBody({ def, flavor }: { def: CardDef; flavor?: boolean }) {
  const { t } = useTranslation();
  const lines = cardRulesText(db, def);
  const length = lines.join(' ').length + (flavor ? def.flavor.length * 0.8 : 0);
  const fit = length > 120 ? 'xlong' : length > 75 ? 'long' : undefined;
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
