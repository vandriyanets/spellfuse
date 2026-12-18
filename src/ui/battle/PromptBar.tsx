import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { infusionText } from '../../content/text';
import { handCardOf, reactionFor } from '../../engine';
import { Button } from '../kit';
import { db, HUMAN, useStore } from '../store';
import { useAim } from './aim/aimStore';
import { useBattle } from './BattleContext';
import { reactionKeyOfDraft, type Step } from './drafts';
import styles from './PromptBar.module.css';

/** "Choose a target" bar with Skip (for optional steps) and Cancel. */
export function PromptBar({ step, prefix, suffix }: { step: Step; prefix?: ReactNode; suffix?: ReactNode }) {
  const { t } = useTranslation();
  const { fillDraft, cancelDraft } = useStore.getState();
  return (
    <div className={styles.bar} role="status">
      <span>
        {prefix}
        {step.prompt}
        {suffix}
      </span>
      {step.kind === 'target' && step.optional && (
        <Button size="sm" onClick={() => fillDraft(step.field, null)}>
          {t('step.skip')}
        </Button>
      )}
      <Button size="sm" onClick={cancelDraft}>
        {t('step.cancel')}
      </Button>
    </div>
  );
}

/** The prompt for the current step of an action (a fused spell's names its Reaction first). */
export function StepPrompt() {
  const { t } = useTranslation();
  const { step, draft, me, game } = useBattle();
  // Mid-drag the arrow already says "pick a target"; the bar would sit on top of it.
  const aiming = useAim((state) => state.from !== null);
  if (!step || aiming) {
    return null;
  }
  if (step.kind !== 'target' && step.kind !== 'unit') {
    return null;
  }
  const fused =
    draft?.kind === 'castSpell' && draft.fuse && step.kind === 'target' && step.field === 'target';
  const key = fused ? reactionKeyOfDraft(db, game, HUMAN, draft) : null;
  const reaction = key ? reactionFor(db, key, draft?.kind === 'castSpell' ? draft.prism : undefined) : null;
  const infusing =
    draft?.kind === 'infuse' && step.kind === 'unit' ? (handCardOf(me, draft.uid) ?? null) : null;
  const def = infusing && db.cards.get(infusing.cardId);
  return (
    <PromptBar
      step={step}
      prefix={reaction ? `${t('fusion.reaction', { name: reaction.name })} · ` : undefined}
      suffix={
        def && (
          <span className={styles.hint}>
            ({t('step.infuseGives', { trait: infusionText(db, def.element) })})
          </span>
        )
      }
    />
  );
}
