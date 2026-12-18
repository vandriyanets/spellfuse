import { useTranslation } from 'react-i18next';
import type { CardDef } from '../../../content/schema';
import { flag } from '../../kit';
import { KeywordBubble } from '../keywords/KeywordBubble';
import { CardArt } from './CardArt';
import { CardBody } from './CardBody';
import styles from './CardView.module.css';
import { StatBadge } from './StatBadge';

export interface CardViewProps {
  def: CardDef;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  /** Cost to show when it differs from the printed cost (Echo copies, discounts). */
  cost?: number;
  flavor?: boolean;
  playable?: boolean;
  selected?: boolean;
  candidate?: boolean;
  dim?: boolean;
  onClick?: () => void;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
}

/** Whether the shown cost is above or below the printed one (Echo, discounts). */
function costDelta(shown: number, printed: number): 'up' | 'down' | undefined {
  if (shown === printed) {
    return undefined;
  }
  return shown > printed ? 'up' : 'down';
}

/** A full card face: cost, art (or text placeholder), name, type line, rules text and stats. */
export function CardView({
  def,
  size = 'md',
  cost,
  flavor,
  onClick,
  onMouseEnter,
  onMouseLeave,
  ...state
}: CardViewProps) {
  const { t } = useTranslation();
  const shown = cost ?? def.cost;
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      className={styles.card}
      data-card={def.id}
      data-el={def.element}
      data-size={size}
      data-playable={flag(state.playable)}
      data-selected={flag(state.selected)}
      data-candidate={flag(state.candidate)}
      data-dim={flag(state.dim)}
      onClick={onClick}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      aria-label={`${def.name}, ${t('card.cost', { value: shown })}`}
    >
      <div className={styles.cost} data-delta={costDelta(shown, def.cost)}>
        {shown}
      </div>
      <CardArt
        className={styles.artSlot}
        image={def.art.image}
        name={def.name}
        element={def.element}
        compact={size === 'sm'}
      />
      {!!def.keywords?.length && (
        <div className={styles.keywords}>
          {def.keywords.map((keyword) => (
            <KeywordBubble key={keyword} mark={keyword} title={t(`rules:kw.${keyword}`)} />
          ))}
        </div>
      )}
      <CardBody def={def} flavor={flavor} />
      {def.type === 'unit' && (
        <>
          <StatBadge kind="atk" value={def.attack ?? 0} className={styles.atk} />
          <StatBadge kind="hp" value={def.health ?? 0} className={styles.hp} />
        </>
      )}
      {def.type === 'weapon' && (
        <>
          <StatBadge kind="atk" value={def.attack ?? 0} className={styles.atk} />
          <StatBadge kind="dur" value={def.durability ?? 0} className={styles.hp} />
          <div className={styles.glyphTag}>{t('card.weapon')}</div>
        </>
      )}
      {def.type === 'glyph' && <div className={styles.glyphTag}>{t('card.glyph')}</div>}
    </Tag>
  );
}
