import { Shield } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { PlayerState } from '../../../engine/types';
import { flag } from '../../kit';
import { db } from '../../store';
import { CardArt } from '../card/CardArt';
import { Floaters } from '../Floaters';
import styles from './HeroView.module.css';

/** A mage: portrait (clickable when targetable), Health, Armor, elements and deck size. */
export function HeroView({
  player,
  candidate,
  onClick,
}: {
  player: PlayerState;
  candidate?: boolean;
  onClick?: () => void;
}) {
  const { t } = useTranslation();
  const hero = db.heroes.get(player.heroId)!;
  return (
    <div className={styles.hero} data-hero={hero.id} data-el={hero.element} data-candidate={flag(candidate)}>
      <button
        type="button"
        className={styles.portrait}
        onClick={onClick}
        aria-label={t('battle.heroLabel', { name: hero.name, hp: player.health, armor: player.armor })}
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
      <div className={styles.hp} aria-hidden>
        {player.health}
      </div>
      {player.armor > 0 && (
        <div className={styles.armor} aria-hidden title={t('battle.armor')}>
          <Shield size={12} />
          {player.armor}
        </div>
      )}
      <div className={styles.meta}>
        <div className={styles.name}>{hero.name}</div>
        <div className={styles.sub}>
          {t(`rules:element.${hero.element}`)} + {t(`rules:element.${player.secondary}`)} ·{' '}
          {t('battle.deck', { n: player.deck.length })}
        </div>
      </div>
    </div>
  );
}
