import { motion } from 'motion/react';
import type { PointerEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { atk, unitRef } from '../../../engine';
import type { Unit } from '../../../engine/types';
import { targetKey, useAimedAt } from '../../battle/aim/aimStore';
import { flag } from '../../kit';
import { db, useStore } from '../../store';
import { CardArt } from '../card/CardArt';
import { StatBadge } from '../card/StatBadge';
import { Floaters } from '../Floaters';
import { KeywordAura, KeywordOverlay } from './KeywordAura';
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
  /** Press to start dragging an attack (see startAimDrag). */
  onPointerDown?: (e: PointerEvent<HTMLElement>) => void;
  onHover?: (cardId: string | null) => void;
}

/** A unit on the board: art, Attack/Health, keyword badges and status overlays. */
export function UnitView(props: UnitViewProps) {
  const { unit, canAttack, candidate, selected, enemy, onClick, onPointerDown, onHover } = props;
  const { t } = useTranslation();
  const def = db.cards.get(unit.cardId)!;
  const key = targetKey(unitRef(unit));
  const aimed = useAimedAt(key);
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
      exit={{
        opacity: 0,
        scale: 0.4,
        y: 14,
        rotate: enemy ? -14 : 14,
        filter: 'grayscale(1) brightness(1.8) blur(3px)',
        transition: { duration: 0.5, ease: 'easeIn' },
      }}
      className={styles.unit}
      style={{ ['--lunge' as string]: enemy ? '26px' : '-26px' }}
      data-unit={unit.cardId}
      data-el={def.element}
      data-guardian={flag(unit.keywords.includes('guardian'))}
      data-can-attack={flag(canAttack)}
      data-candidate={flag(candidate)}
      data-selected={flag(selected)}
      data-ascended={flag(unit.ascended)}
      data-elusive={flag(unit.keywords.includes('elusive'))}
      data-hushed={flag(unit.hushed)}
      data-lunge={flag(lunge)}
      data-aimed={aimed}
      data-target={key}
      onClick={onClick}
      onPointerDown={onPointerDown}
      onMouseEnter={() => onHover?.(unit.cardId)}
      onMouseLeave={() => onHover?.(null)}
      aria-label={label}
    >
      <KeywordAura unit={unit} ready={canAttack} enemy={enemy} />
      {/* The card itself: frame, art and status overlays. */}
      <div className={styles.body}>
        <CardArt
          className={styles.art}
          image={def.art.image}
          name={def.name}
          element={def.element}
          size="unit"
        />
        <KeywordOverlay unit={unit} enemy={enemy} />
        <UnitEffects unit={unit} sleepy={sleepy} />
      </div>
      <UnitBadges unit={unit} />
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
