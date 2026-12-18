import { Shield } from 'lucide-react';
import { type PointerEvent, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { heroOf } from '../../../content/db';
import type { PlayerState } from '../../../engine/types';
import { targetKey, useAimedAt } from '../../battle/aim/aimStore';
import { flag, useBump } from '../../kit';
import { db, HUMAN, useStore } from '../../store';
import { CardArt } from '../card/CardArt';
import { Floaters } from '../Floaters';
import { HealthHalo } from './HealthHalo';
import styles from './HeroView.module.css';
import { WeaponBadge } from './WeaponBadge';

/** A mage: portrait (clickable when targetable or ready to swing a weapon) in its Health halo, Health, Armor, weapon, elements and deck size. */
export function HeroView({
  player,
  candidate,
  canAttack,
  selected,
  onClick,
  onPointerDown,
  onHover,
}: {
  player: PlayerState;
  candidate?: boolean;
  /** Holding a weapon that can swing now (green glow). */
  canAttack?: boolean;
  /** Picked as the attacker of the action being built. */
  selected?: boolean;
  onClick?: () => void;
  /** Press to start dragging a weapon attack (see startAimDrag). */
  onPointerDown?: (event: PointerEvent<HTMLElement>) => void;
  onHover?: (cardId: string | null) => void;
}) {
  const { t } = useTranslation();
  const hero = heroOf(db, player.heroId);
  const lunge = useStore((state) => state.heroLunge === player.id);
  const key = targetKey({ kind: 'hero', player: player.id });
  const aimed = useAimedAt(key);
  const healthRef = useRef<HTMLDivElement>(null);
  const armor = useRef<HTMLDivElement>(null);
  useBump(healthRef, player.health);
  useBump(armor, player.armor);
  return (
    <div
      className={styles.hero}
      data-hero={hero.id}
      data-el={hero.element}
      data-candidate={flag(candidate)}
      data-can-attack={flag(canAttack)}
      data-selected={flag(selected)}
      data-lunge={flag(lunge)}
      data-aimed={aimed}
      style={{ ['--lunge' as string]: player.id === HUMAN ? '-22px' : '22px' }}
    >
      <div className={styles.frame}>
        <HealthHalo health={player.health} max={player.maxHealth} />
        <button
          type="button"
          className={styles.portrait}
          data-target={key}
          onClick={onClick}
          onPointerDown={onPointerDown}
          aria-label={t('battle.heroLabel', { name: hero.name, health: player.health, armor: player.armor })}
          title={canAttack ? t('battle.heroCanAttack') : undefined}
          disabled={!onClick}
        >
          <CardArt
            className={styles.art}
            image={hero.art.image}
            name={hero.name}
            element={hero.element}
            size="hero"
          />
          <Floaters target={{ kind: 'hero', player: player.id }} />
        </button>
      </div>
      {player.weapon && <WeaponBadge weapon={player.weapon} onHover={onHover} />}
      <div ref={healthRef} className={styles.hp} aria-hidden>
        {player.health}
      </div>
      {player.armor > 0 && (
        <div ref={armor} className={styles.armor} aria-hidden title={t('battle.armor')}>
          <Shield size="0.9em" />
          {player.armor}
        </div>
      )}
      <div className={styles.meta}>
        <div className={styles.name}>{hero.name}</div>
        <div className={styles.sub}>
          {t(`rules:element.${hero.element}`)} + {t(`rules:element.${player.secondary}`)} ·{' '}
          {t('battle.deck', { value: player.deck.length })}
        </div>
      </div>
    </div>
  );
}
