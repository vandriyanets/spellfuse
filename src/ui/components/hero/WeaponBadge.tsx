import { useTranslation } from 'react-i18next';
import type { Weapon } from '../../../engine/types';
import { db } from '../../store';
import { CardArt } from '../card/CardArt';
import { StatBadge } from '../card/StatBadge';
import styles from './WeaponBadge.module.css';

/** The weapon a hero holds: a small medallion on the portrait with its Attack and Durability. */
export function WeaponBadge({
  weapon,
  onHover,
}: {
  weapon: Weapon;
  onHover?: (cardId: string | null) => void;
}) {
  const { t } = useTranslation();
  const def = db.cards.get(weapon.cardId);
  if (!def) {
    return null;
  }
  const label = t('battle.weapon', { name: def.name, attack: weapon.attack, durability: weapon.durability });
  return (
    <div
      className={styles.weapon}
      data-el={def.element}
      data-testid="hero-weapon"
      role="img"
      aria-label={label}
      title={label}
      onMouseEnter={() => onHover?.(def.id)}
      onMouseLeave={() => onHover?.(null)}
    >
      <CardArt
        className={styles.art}
        image={def.art.image}
        name={def.name}
        element={def.element}
        size="unit"
      />
      <StatBadge
        kind="atk"
        value={weapon.attack}
        buffed={weapon.attack > (def.attack ?? 0)}
        className={styles.atk}
      />
      <StatBadge kind="dur" value={weapon.durability} className={styles.dur} />
    </div>
  );
}
