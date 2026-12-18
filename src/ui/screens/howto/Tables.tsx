import { useTranslation } from 'react-i18next';
import { ELEMENTS, type Element, KEYWORDS } from '../../../content/schema';
import { effectsText, infusionText, reactionText } from '../../../content/text';
import { ElementIcon } from '../../components/card/ElementIcon';
import { db } from '../../store';
import styles from './HowTo.module.css';

/** Every element pair and its fusion Reaction. */
export function ReactionTable() {
  const { t } = useTranslation();
  return (
    <table className={styles.table}>
      <thead>
        <tr>
          <th>{t('howto.pair')}</th>
          <th>{t('howto.reaction')}</th>
          <th>{t('howto.effect')}</th>
        </tr>
      </thead>
      <tbody>
        {Object.entries(db.elements.reactions).map(([key, reaction]) => (
          <tr key={key}>
            <td>
              {key.split('+').map((element, index) => (
                <span key={index} data-el={element} className={styles.element}>
                  <ElementIcon element={element as Element} size={16} /> {t(`rules:element.${element}`)}
                </span>
              ))}
            </td>
            <td>
              <b>{reaction.name}</b>
            </td>
            <td>{reactionText(db, reaction)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** The trait each element gives when infused. */
export function InfusionTable() {
  const { t } = useTranslation();
  return (
    <table className={styles.table}>
      <tbody>
        {ELEMENTS.map((element) => (
          <tr key={element}>
            <td data-el={element} className={styles.strongElement}>
              <ElementIcon element={element as Element} size={16} /> {t(`rules:element.${element}`)}
            </td>
            <td>{infusionText(db, element)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Keywords, triggers and statuses with their explanations. */
export function KeywordTable() {
  const { t } = useTranslation();
  const rows: [string, string][] = [
    ...KEYWORDS.map((keyword): [string, string] => [`rules:kw.${keyword}`, `rules:kwHelp.${keyword}`]),
    ...['arrive', 'farewell', 'dawn', 'dusk', 'spellsong'].map((trigger): [string, string] => [
      `rules:trigger.${trigger}`,
      `rules:kwHelp.${trigger}`,
    ]),
    ...['frozen', 'hushed'].map((status): [string, string] => [
      `rules:kw.${status}`,
      `rules:kwHelp.${status}`,
    ]),
  ];
  return (
    <table className={styles.table}>
      <tbody>
        {rows.map(([name, help]) => (
          <tr key={name}>
            <td>
              <b>{t(name)}</b>
            </td>
            <td>{t(help)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** The four mages and their hero powers. */
export function HeroTable() {
  return (
    <table className={styles.table}>
      <tbody>
        {db.heroList.map((hero) => (
          <tr key={hero.id}>
            <td data-el={hero.element} className={styles.strongElement}>
              {hero.name}
            </td>
            <td>
              <b>{hero.power.name}</b> ({db.rules.heroPowerCost}): {effectsText(db, hero.power.effects)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
