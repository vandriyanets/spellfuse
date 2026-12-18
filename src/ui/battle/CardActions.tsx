import type { CardDef } from '../../content/schema';
import type { CardInst } from '../../engine/types';
import { useStore } from '../store';
import { useTranslate } from '../useTranslate';
import { ActionRune } from './ActionRune';
import { useBattle } from './BattleContext';
import { chipsFor } from './chips';
import type { Draft } from './drafts';
import styles from './Hand.module.css';

/** The action runes above a selected hand card: Fuse / Cast / Overcharge / Infuse, Play, Equip, Set Glyph. */
export function CardActions({ inst, def }: { inst: CardInst; def: CardDef }) {
  const translate = useTranslate();
  const { game, setCostPreview } = useBattle();
  const { beginDraft, dispatch } = useStore.getState();
  const run = (draft?: Draft) => (draft ? beginDraft(draft) : dispatch({ type: 'setGlyph', uid: inst.uid }));
  return (
    <div className={styles.chips} data-testid="card-actions" data-stagger>
      {chipsFor(game, inst, def, translate).map((chip) => (
        <ActionRune key={chip.kind} chip={chip} onRun={run} onPreview={setCostPreview} />
      ))}
    </div>
  );
}
