import { useTranslation } from 'react-i18next';
import type { Unit } from '../../../engine/types';
import { KeywordBubble, type Mark } from '../keywords/KeywordBubble';
import styles from './Unit.module.css';

/** Keyword and state bubbles above a unit. */
export function UnitBadges({ unit }: { unit: Unit }) {
  const { t } = useTranslation();
  const marks: Mark[] = [
    ...(unit.ascended ? (['ascended'] as const) : []),
    ...unit.keywords.filter((keyword) => keyword !== 'barrier'),
    ...(unit.attunement > 0 ? (['attunement'] as const) : []),
    ...(unit.hushed ? (['hushed'] as const) : []),
  ];
  return (
    <div className={styles.badges}>
      {marks.map((mark) => (
        <KeywordBubble key={mark} mark={mark} title={t(`rules:kw.${mark}`, { value: unit.attunement })} />
      ))}
    </div>
  );
}
