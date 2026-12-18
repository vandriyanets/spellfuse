import { Moon, Snowflake } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Unit } from '../../../engine/types';
import styles from './UnitEffects.module.css';

/** Overlays for Barrier, Frozen, "just arrived" and infusion pips. */
export function UnitEffects({ unit, sleepy }: { unit: Unit; sleepy: boolean }) {
  const { t } = useTranslation();
  return (
    <>
      {unit.keywords.includes('barrier') && <div className={styles.barrier} />}
      {unit.frozen && (
        <div className={styles.frozen}>
          <Snowflake size="3.4em" />
        </div>
      )}
      {sleepy && (
        <div className={styles.sleep} title={t('battle.sleepy')}>
          <Moon size="1.2em" />
        </div>
      )}
      {unit.infusions.length > 0 && (
        <div className={styles.pips}>
          {unit.infusions.map((element, index) => (
            <span key={index} className={styles.pip} data-element={element} />
          ))}
        </div>
      )}
    </>
  );
}
