import clsx from 'clsx';
import { Shield } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { PlayerState } from '../../engine/types';
import { db } from '../store';
import { CardArt } from './CardArt';
import { Floaters } from './Floaters';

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
    <div className={clsx('hero', candidate && 'candidate')} data-el={hero.element}>
      <button
        type="button"
        className="portrait"
        onClick={onClick}
        style={{ padding: 0 }}
        aria-label={t('battle.heroLabel', { name: hero.name, hp: player.health, armor: player.armor })}
        disabled={!onClick}
      >
        <CardArt image={hero.art.image} name={hero.name} element={hero.element} size="hero" />
        <Floaters target={{ kind: 'hero', player: player.id }} />
      </button>
      <div className="hp" aria-hidden>
        {player.health}
      </div>
      {player.armor > 0 && (
        <div className="armor" aria-hidden title={t('battle.armor')}>
          <Shield size={12} />
          {player.armor}
        </div>
      )}
      <div className="meta">
        <div className="n">{hero.name}</div>
        <div className="sub">
          {t(`rules:element.${hero.element}`)} + {t(`rules:element.${player.secondary}`)} ·{' '}
          {t('battle.deck', { n: player.deck.length })}
        </div>
      </div>
    </div>
  );
}
