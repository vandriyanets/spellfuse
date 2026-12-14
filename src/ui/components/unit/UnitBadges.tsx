import { useTranslation } from 'react-i18next';
import type { Unit } from '../../../engine/types';
import { KeywordBubble, type Mark } from '../keywords/KeywordBubble';
import styles from './Unit.module.css';

/** Keyword and state bubbles above a unit. */
export function UnitBadges({ unit }: { unit: Unit }) {
  const { t } = useTranslation();
  const marks: Mark[] = [
    ...(unit.ascended ? (['ascended'] as const) : []),
    ...unit.keywords.filter((k) => k !== 'barrier'),
    ...(unit.attunement > 0 ? (['attunement'] as const) : []),
    ...(unit.hushed ? (['hushed'] as const) : []),
  ];
  return (
    <div className={styles.badges}>
      {marks.map((m) => (
        <KeywordBubble key={m} mark={m} title={t(`rules:kw.${m}`, { n: unit.attunement })} />
      ))}
    </div>
  );
}
