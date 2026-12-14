import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { infusionText } from '../../content/text';
import { Button } from '../kit';
import { db, useStore } from '../store';
import { useAim } from './aim/aimStore';
import { useBattle } from './BattleContext';
import type { Step } from './drafts';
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
      {step.t === 'target' && step.optional && (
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

/** The prompt for the current step of a non-fusion action (fusions show their own tray). */
export function StepPrompt() {
  const { t } = useTranslation();
  const { step, draft, me } = useBattle();
  // Mid-drag the arrow already says "pick a target"; the bar would sit on top of it.
  const aiming = useAim((s) => s.from !== null);
  if (!step || draft?.kind === 'fuse' || aiming) return null;
  if (step.t !== 'target' && step.t !== 'unit' && step.t !== 'secondSpell') return null;
  const infusing =
    draft?.kind === 'infuse' && step.t === 'unit' ? me.hand.find((c) => c.uid === draft.uid) : null;
  const def = infusing && db.cards.get(infusing.cardId);
  return (
    <PromptBar
      step={step}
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
