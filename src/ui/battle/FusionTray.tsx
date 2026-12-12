import { Zap } from 'lucide-react';
import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import type { CardDef } from '../../content/schema';
import { reactionText } from '../../content/text';
import { fusionCost, reactionFor } from '../../engine';
import { CardView } from '../components/card/CardView';
import { Button, Chip, Muted, Row } from '../kit';
import { db, HUMAN, useStore } from '../store';
import { useBattle } from './BattleContext';
import { type Draft, reactionKeyOfDraft } from './drafts';
import styles from './FusionTray.module.css';
import { PromptBar } from './PromptBar';

type FuseDraft = Extract<Draft, { kind: 'fuse' }>;

/** One half of the fusion, with its Overcharge toggle. */
function Part({ def, on, onToggle }: { def: CardDef; on: boolean; onToggle: (v: boolean) => void }) {
  const { t } = useTranslation();
  return (
    <div className={styles.col}>
      <CardView def={def} size="sm" />
      {def.overcharge && (
        <Chip>
          <input type="checkbox" checked={on} onChange={(e) => onToggle(e.target.checked)} />
          <Zap size={12} /> {t('chip.overchargeShort', { n: def.overcharge.lock })}
        </Chip>
      )}
    </div>
  );
}

/** Preview of a fusion (both spells, the Reaction, the cost), then a compact bar while choosing targets. */
export function FusionTray() {
  const { t } = useTranslation();
  const { game, draft, step, myTurn } = useBattle();
  const { cancelDraft, fillDraft, updateDraft } = useStore.getState();
  if (draft?.kind !== 'fuse' || !myTurn) return null;
  const d: FuseDraft = draft;
  const p = game.players[HUMAN];
  const A = p.hand.find((c) => c.uid === d.a);
  const B = d.b !== undefined ? p.hand.find((c) => c.uid === d.b) : undefined;
  const defA = A && db.cards.get(A.cardId);
  const defB = B && db.cards.get(B.cardId);
  const key = reactionKeyOfDraft(db, game, HUMAN, d);
  const reaction = key ? reactionFor(db, key, d.prism) : null;
  if (!defA) return null;
  if (d.confirmed && step) {
    return (
      <PromptBar step={step} prefix={reaction ? `${t('fusion.reaction', { name: reaction.name })} · ` : ''} />
    );
  }
  return (
    <motion.div className={styles.tray} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
      <Part def={defA} on={d.overA} onToggle={(v) => updateDraft({ ...d, overA: v, ta: undefined })} />
      <span className={styles.plus}>+</span>
      {defB ? (
        <Part def={defB} on={d.overB} onToggle={(v) => updateDraft({ ...d, overB: v, tb: undefined })} />
      ) : (
        <div className={styles.placeholder}>{t('step.secondSpell')}</div>
      )}
      <span className={styles.plus}>=</span>
      <div className={styles.reaction}>
        {reaction ? (
          <>
            <h3>{t('fusion.reaction', { name: reaction.name })}</h3>
            <p>{reactionText(db, reaction)}</p>
          </>
        ) : (
          <Muted>{t('fusion.pickSecond')}</Muted>
        )}
        {A && B && <Chip>{t('fusion.cost', { n: fusionCost(db, p, A, B) })}</Chip>}
        {step && step.t !== 'confirm' && step.t !== 'secondSpell' && (
          <p className={styles.prompt}>{step.prompt}</p>
        )}
        <Row style={{ marginTop: 8 }}>
          {step?.t === 'confirm' && (
            <Button variant="primary" onClick={() => fillDraft('confirmed', true)}>
              {t('fusion.go')}
            </Button>
          )}
          <Button size="sm" onClick={cancelDraft}>
            {t('step.cancel')}
          </Button>
        </Row>
      </div>
    </motion.div>
  );
}
