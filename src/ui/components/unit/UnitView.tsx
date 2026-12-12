import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { atk } from '../../../engine';
import type { Unit } from '../../../engine/types';
import { flag } from '../../kit';
import { db, useStore } from '../../store';
import { CardArt } from '../card/CardArt';
import { StatBadge } from '../card/StatBadge';
import { Floaters } from '../Floaters';
import styles from './Unit.module.css';
import { UnitBadges } from './UnitBadges';
import { UnitEffects } from './UnitEffects';

export interface UnitViewProps {
  unit: Unit;
  canAttack?: boolean;
  candidate?: boolean;
  selected?: boolean;
  enemy?: boolean;
  onClick?: () => void;
  onHover?: (cardId: string | null) => void;
}

/** A unit on the board: art, Attack/Health, keyword badges and status overlays. */
export function UnitView({ unit, canAttack, candidate, selected, enemy, onClick, onHover }: UnitViewProps) {
  const { t } = useTranslation();
  const def = db.cards.get(unit.cardId)!;
  const lunge = useStore((s) => s.lunge === unit.uid);
  const turn = useStore((s) => s.battle?.game.turn);
  const a = atk(unit);
  const sleepy = !enemy && unit.summonedTurn === turn && !unit.keywords.includes('swift');
  const keywords = unit.keywords.map((x) => t(`rules:kw.${x}`)).join(', ');
  const label = `${def.name}, ${a}/${unit.health}${keywords ? `, ${keywords}` : ''}${unit.frozen ? `, ${t('rules:kw.frozen')}` : ''}`;
  return (
    <motion.button
      type="button"
      layout
      initial={{ opacity: 0, scale: 0.6, y: enemy ? -30 : 30 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.4, rotate: enemy ? -12 : 12, transition: { duration: 0.35 } }}
      className={styles.unit}
      style={{ ['--lunge' as string]: enemy ? '26px' : '-26px' }}
      data-unit={unit.cardId}
      data-el={def.element}
      data-guardian={flag(unit.keywords.includes('guardian'))}
      data-can-attack={flag(canAttack)}
      data-candidate={flag(candidate)}
      data-selected={flag(selected)}
      data-ascended={flag(unit.ascended)}
      data-lunge={flag(lunge)}
      onClick={onClick}
      onMouseEnter={() => onHover?.(unit.cardId)}
      onMouseLeave={() => onHover?.(null)}
      aria-label={label}
    >
      <CardArt
        className={styles.art}
        image={def.art.image}
        name={def.name}
        element={def.element}
        size="unit"
      />
      <UnitBadges unit={unit} />
      <UnitEffects unit={unit} sleepy={sleepy} />
      <StatBadge kind="atk" value={a} buffed={a > (def.attack ?? 0)} className={styles.atk} />
      <StatBadge
        kind="hp"
        value={unit.health}
        hurt={unit.health < unit.maxHealth}
        buffed={unit.maxHealth > (def.health ?? 0)}
        className={styles.hp}
      />
      <Floaters target={{ kind: 'unit', uid: unit.uid }} />
    </motion.button>
  );
}
