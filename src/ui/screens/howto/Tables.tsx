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
        {Object.entries(db.elements.reactions).map(([k, rx]) => (
          <tr key={k}>
            <td>
              {k.split('+').map((e, i) => (
                <span key={i} data-el={e} className={styles.element}>
                  <ElementIcon element={e as Element} size={16} /> {t(`rules:element.${e}`)}
                </span>
              ))}
            </td>
            <td>
              <b>{rx.name}</b>
            </td>
            <td>{reactionText(db, rx)}</td>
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
        {ELEMENTS.map((e) => (
          <tr key={e}>
            <td data-el={e} className={styles.strongElement}>
              <ElementIcon element={e as Element} size={16} /> {t(`rules:element.${e}`)}
            </td>
            <td>{infusionText(db, e)}</td>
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
    ...KEYWORDS.map((k): [string, string] => [`rules:kw.${k}`, `rules:kwHelp.${k}`]),
    ...['arrive', 'farewell', 'dawn', 'dusk', 'spellsong'].map((k): [string, string] => [
      `rules:trigger.${k}`,
      `rules:kwHelp.${k}`,
    ]),
    ...['frozen', 'hushed'].map((k): [string, string] => [`rules:kw.${k}`, `rules:kwHelp.${k}`]),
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
        {db.heroList.map((h) => (
          <tr key={h.id}>
            <td data-el={h.element} className={styles.strongElement}>
              {h.name}
            </td>
            <td>
              <b>{h.power.name}</b> ({db.rules.heroPowerCost}): {effectsText(db, h.power.effects)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
