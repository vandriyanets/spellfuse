import { Crown, Eye, HeartPulse, type LucideIcon, Shield, Sparkles, Target, Wind } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Unit } from '../../../engine/types';
import styles from './Unit.module.css';

/** Small icons above a unit for its keywords. */
export function UnitBadges({ unit }: { unit: Unit }) {
  const { t } = useTranslation();
  const has = (k: string) => unit.keywords.includes(k as never);
  const badges: [boolean, LucideIcon, string][] = [
    [unit.ascended, Crown, t('rules:kw.ascended')],
    [has('ranged'), Target, t('rules:kw.ranged')],
    [has('swift'), Wind, t('rules:kw.swift')],
    [has('lifebond'), HeartPulse, t('rules:kw.lifebond')],
    [has('elusive'), Eye, t('rules:kw.elusive')],
    [has('guardian'), Shield, t('rules:kw.guardian')],
    [unit.attunement > 0, Sparkles, t('rules:kw.attunement', { n: unit.attunement })],
  ];
  return (
    <div className={styles.badges}>
      {badges.map(([on, Icon, title]) =>
        on ? (
          <span key={title} className={styles.badge} title={title}>
            <Icon size={12} />
          </span>
        ) : null,
      )}
    </div>
  );
}
