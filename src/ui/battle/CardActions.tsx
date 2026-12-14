import { useTranslation } from 'react-i18next';
import type { CardDef } from '../../content/schema';
import type { CardInst } from '../../engine/types';
import { Button } from '../kit';
import { useStore } from '../store';
import { useBattle } from './BattleContext';
import { chipsFor } from './chips';
import styles from './Hand.module.css';

/** The action buttons above a selected hand card: Play / Cast / Overcharge / Fuse / Infuse / Set Glyph. */
export function CardActions({ inst, def }: { inst: CardInst; def: CardDef }) {
  const { t } = useTranslation();
  const { game } = useBattle();
  const { beginDraft, dispatch } = useStore.getState();
  return (
    <div className={styles.chips} data-testid="card-actions" data-stagger>
      {chipsFor(game, inst, def, (k, o) => String(t(k, o ?? {}))).map((c) => (
        <Button
          key={c.label}
          size="sm"
          variant={c.primary ? 'primary' : 'default'}
          disabled={!!c.disabled}
          title={c.disabled}
          onClick={(e) => {
            e.stopPropagation();
            if (c.draft) beginDraft(c.draft);
            else dispatch({ type: 'setGlyph', uid: inst.uid });
          }}
        >
          {c.label}
        </Button>
      ))}
    </div>
  );
}
