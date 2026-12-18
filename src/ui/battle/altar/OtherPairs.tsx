import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ElementIcon } from '../../components/card/ElementIcon';
import { flag } from '../../kit';
import type { AltarCombo } from './altarQueries';
import styles from './OtherPairs.module.css';

interface Props {
  combos: AltarCombo[];
  name: (altarCombo: AltarCombo) => string;
  text: (altarCombo: AltarCombo) => string;
}

/** The Altar's other pairs (none in your hand now): point at one to read its Reaction. */
export function OtherPairs({ combos, name, text }: Props) {
  const { t } = useTranslation();
  const [info, setInfo] = useState<AltarCombo | null>(null);
  if (!combos.length) {
    return null;
  }
  return (
    <>
      <h4 className={styles.subhead}>{t('altar.others')}</h4>
      <div className={styles.rest}>
        {combos.map((combo) => (
          <button
            key={combo.partner}
            type="button"
            className={styles.chip}
            data-el={combo.partner}
            data-on={flag(info?.partner === combo.partner)}
            onPointerEnter={() => setInfo(combo)}
            onPointerLeave={() => setInfo(null)}
            onFocus={() => setInfo(combo)}
            onBlur={() => setInfo(null)}
            onClick={() => setInfo(combo)}
          >
            <ElementIcon element={combo.partner} />
            {name(combo)}
          </button>
        ))}
      </div>
      <p className={styles.info} aria-live="polite">
        {info ? `${name(info)}: ${text(info)}` : t('altar.hint')}
      </p>
    </>
  );
}
