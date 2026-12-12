import clsx from 'clsx';
import { Crown, Eye, HeartPulse, Moon, Shield, Snowflake, Sparkles, Target, Wind } from 'lucide-react';
import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { atk } from '../../engine/engine';
import type { Unit } from '../../engine/types';
import { db, useStore } from '../store';
import { CardArt } from './CardArt';
import { Floaters } from './Floaters';

export function UnitView({
  unit,
  canAttack,
  candidate,
  selected,
  enemy,
  onClick,
  onHover,
}: {
  unit: Unit;
  canAttack?: boolean;
  candidate?: boolean;
  selected?: boolean;
  enemy?: boolean;
  onClick?: () => void;
  onHover?: (id: string | null) => void;
}) {
  const { t } = useTranslation();
  const def = db.cards.get(unit.cardId)!;
  const lunge = useStore((s) => s.lunge === unit.uid);
  const a = atk(unit);
  const k = (name: string) => unit.keywords.includes(name as never);
  const sleepy = !enemy && unit.summonedTurn === useStore.getState().battle?.game.turn && !k('swift');
  const label = `${def.name}, ${a}/${unit.health}${unit.keywords.length ? `, ${unit.keywords.map((x) => t(`rules:kw.${x}`)).join(', ')}` : ''}${unit.frozen ? `, ${t('rules:kw.frozen')}` : ''}`;
  return (
    <motion.button
      type="button"
      layout
      initial={{ opacity: 0, scale: 0.6, y: enemy ? -30 : 30 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.4, rotate: enemy ? -12 : 12, transition: { duration: 0.35 } }}
      className={clsx(
        'unit',
        k('guardian') && 'guardian',
        canAttack && 'can-attack',
        candidate && 'candidate',
        selected && 'selected',
        unit.ascended && 'ascended',
        lunge && 'lunge',
      )}
      style={{ ['--lunge' as string]: enemy ? '26px' : '-26px', padding: 0 }}
      data-el={def.element}
      onClick={onClick}
      onMouseEnter={() => onHover?.(unit.cardId)}
      onMouseLeave={() => onHover?.(null)}
      aria-label={label}
    >
      <CardArt image={def.art.image} name={def.name} element={def.element} size="unit" />
      <div className="badges">
        {unit.ascended && (
          <span className="badge" title={t('rules:kw.ascended')}>
            <Crown size={12} />
          </span>
        )}
        {k('ranged') && (
          <span className="badge" title={t('rules:kw.ranged')}>
            <Target size={12} />
          </span>
        )}
        {k('swift') && (
          <span className="badge" title={t('rules:kw.swift')}>
            <Wind size={12} />
          </span>
        )}
        {k('lifebond') && (
          <span className="badge" title={t('rules:kw.lifebond')}>
            <HeartPulse size={12} />
          </span>
        )}
        {k('elusive') && (
          <span className="badge" title={t('rules:kw.elusive')}>
            <Eye size={12} />
          </span>
        )}
        {k('guardian') && (
          <span className="badge" title={t('rules:kw.guardian')}>
            <Shield size={12} />
          </span>
        )}
        {unit.attunement > 0 && (
          <span className="badge" title={t('rules:kw.attunement', { n: unit.attunement })}>
            <Sparkles size={12} />
          </span>
        )}
      </div>
      {k('barrier') && <div className="barrier-fx" />}
      {unit.frozen && (
        <div className="frozen-fx">
          <Snowflake size={34} />
        </div>
      )}
      {sleepy && (
        <div className="sleep" title={t('battle.sleepy')}>
          <Moon size={14} />
        </div>
      )}
      {unit.infusions.length > 0 && (
        <div className="pips">
          {unit.infusions.map((el, i) => (
            <span key={i} className="pip" data-el={el} />
          ))}
        </div>
      )}
      <div className={clsx('stat atk', a > (def.attack ?? 0) && 'buffed')}>{a}</div>
      <div
        className={clsx(
          'stat hp',
          unit.health < unit.maxHealth && 'hurt',
          unit.maxHealth > (def.health ?? 0) && 'buffed',
        )}
      >
        {unit.health}
      </div>
      <Floaters target={{ kind: 'unit', uid: unit.uid }} />
    </motion.button>
  );
}
