import clsx from 'clsx';
import { useTranslation } from 'react-i18next';
import type { CardDef } from '../../content/schema';
import { cardRulesText } from '../../content/text';
import { db } from '../store';
import { CardArt } from './CardArt';
import { RulesText } from './RulesText';

export interface CardViewProps {
  def: CardDef;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  cost?: number;
  flavor?: boolean;
  className?: string;
  onClick?: () => void;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
  title?: string;
}

export function CardView({
  def,
  size = 'md',
  cost,
  flavor,
  className,
  onClick,
  onMouseEnter,
  onMouseLeave,
  title,
}: CardViewProps) {
  const { t } = useTranslation();
  const shown = cost ?? def.cost;
  const lines = cardRulesText(db, def);
  const length = lines.join(' ').length + (flavor ? def.flavor.length * 0.8 : 0);
  const fit = length > 120 ? 'xlong' : length > 75 ? 'long' : undefined;
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      className={clsx('card', size, className)}
      data-el={def.element}
      onClick={onClick}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      title={title}
      aria-label={`${def.name}, ${t('card.cost', { n: shown })}`}
      style={onClick ? { padding: 0, font: 'inherit', textAlign: 'inherit' } : undefined}
    >
      <div className={clsx('cost', shown > def.cost && 'up', shown < def.cost && 'down')}>{shown}</div>
      <CardArt image={def.art.image} name={def.name} element={def.element} />
      <div className="name">{def.name}</div>
      <div className="typeline">
        <span className={clsx('rarity-dot', def.rarity)} title={t(`rules:rarity.${def.rarity}`)} />
        {t(`rules:type.${def.type}`)} · {t(`rules:element.${def.element}`)}
      </div>
      <div className={clsx('text', fit)}>
        <RulesText lines={lines} />
        {flavor && def.flavor && <div className="flavor">{def.flavor}</div>}
      </div>
      {def.type === 'unit' && (
        <>
          <div className="stat atk">{def.attack}</div>
          <div className="stat hp">{def.health}</div>
        </>
      )}
      {def.type === 'glyph' && <div className="glyph-tag">{t('card.glyph')}</div>}
    </Tag>
  );
}
