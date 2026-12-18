import { Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cardRulesText } from '../../content/text';
import type { PlayerState } from '../../engine/types';
import { flag } from '../kit';
import { db } from '../store';
import styles from './GlyphSlots.module.css';

/** Glyph slots. Enemy glyphs stay face-down; your own show their element and text on hover. */
export function GlyphSlots({
  player,
  hidden,
  onHover,
}: {
  player: PlayerState;
  hidden?: boolean;
  onHover?: (id: string | null) => void;
}) {
  const { t } = useTranslation();
  const label = hidden
    ? t('battle.enemyGlyphs', { value: player.glyphs.length })
    : t('battle.myGlyphs', { value: player.glyphs.length });
  return (
    <div className={styles.glyphs} role="group" aria-label={label}>
      {Array.from({ length: db.rules.maxGlyphs }, (_, slot) => {
        const glyph = player.glyphs[slot];
        const def = glyph && !hidden ? db.cards.get(glyph.cardId) : null;
        const shownTitle = def ? `${def.name}: ${cardRulesText(db, def).join(' ')}` : t('battle.emptyGlyph');
        const title = hidden ? t('battle.hiddenGlyph') : shownTitle;
        return (
          <span
            key={slot}
            className={styles.slot}
            data-on={flag(glyph)}
            data-el={def?.element}
            title={title}
            onMouseEnter={() => def && onHover?.(def.id)}
            onMouseLeave={() => def && onHover?.(null)}
          >
            {glyph && (hidden ? '?' : <Sparkles size={14} />)}
          </span>
        );
      })}
    </div>
  );
}
