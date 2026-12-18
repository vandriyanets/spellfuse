import { motion } from 'motion/react';
import type { PointerEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { cardOf } from '../../../content/db';
import type { CardDef } from '../../../content/schema';
import { attackOf, unitRef } from '../../../engine';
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
  onPointerDown?: (event: PointerEvent<HTMLElement>) => void;
  onHover?: (cardId: string | null) => void;
}

/** A unit arrives from its owner's side and faints by fading to grey and tipping over; it lunges toward the enemy. */
const UNIT_MOTION = {
  enterScale: 0.6,
  enterPx: 30,
  faintTiltDeg: 14,
  faint: {
    opacity: 0,
    scale: 0.4,
    y: 14,
    filter: 'grayscale(1) brightness(1.8) blur(3px)',
    transition: { duration: 0.5, ease: 'easeIn' },
  },
  lungePx: 26,
} as const;

/** The card itself: frame, art and status overlays. */
function UnitCard({
  unit,
  def,
  enemy,
  sleepy,
}: {
  unit: Unit;
  def: CardDef;
  enemy?: boolean;
  sleepy: boolean;
}) {
  return (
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
  );
}

/** Keyword badges and the Attack / Health gems (marked when buffed or hurt). */
function UnitStats({ unit, def }: { unit: Unit; def: CardDef }) {
  const attack = attackOf(unit);
  return (
    <>
      <UnitBadges unit={unit} />
      <StatBadge kind="atk" value={attack} buffed={attack > (def.attack ?? 0)} className={styles.atk} />
      <StatBadge
        kind="hp"
        value={unit.health}
        hurt={unit.health < unit.maxHealth}
        buffed={unit.maxHealth > (def.health ?? 0)}
        className={styles.hp}
      />
    </>
  );
}

/** A unit on the board: art, Attack/Health, keyword badges and status overlays. */
export function UnitView(props: UnitViewProps) {
  const { unit, canAttack, candidate, selected, enemy, onClick, onPointerDown, onHover } = props;
  const { t } = useTranslation();
  const def = cardOf(db, unit.cardId);
  const key = targetKey(unitRef(unit));
  const aimed = useAimedAt(key);
  const lunge = useStore((state) => state.lunge === unit.uid);
  const turn = useStore((state) => state.battle?.game.turn);
  const attack = attackOf(unit);
  const sleepy = !enemy && unit.summonedTurn === turn && !unit.keywords.includes('swift');
  const keywords = unit.keywords.map((keyword) => t(`rules:kw.${keyword}`)).join(', ');
  const frozen = unit.frozen ? `, ${t('rules:kw.frozen')}` : '';
  const label = `${def.name}, ${attack}/${unit.health}${keywords ? `, ${keywords}` : ''}${frozen}`;
  return (
    <motion.button
      type="button"
      layout
      initial={{
        opacity: 0,
        scale: UNIT_MOTION.enterScale,
        y: enemy ? -UNIT_MOTION.enterPx : UNIT_MOTION.enterPx,
      }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ ...UNIT_MOTION.faint, rotate: enemy ? -UNIT_MOTION.faintTiltDeg : UNIT_MOTION.faintTiltDeg }}
      className={styles.unit}
      style={{ ['--lunge' as string]: `${enemy ? UNIT_MOTION.lungePx : -UNIT_MOTION.lungePx}px` }}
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
      <UnitCard unit={unit} def={def} enemy={enemy} sleepy={sleepy} />
      <UnitStats unit={unit} def={def} />
      <Floaters target={{ kind: 'unit', uid: unit.uid }} />
    </motion.button>
  );
}
