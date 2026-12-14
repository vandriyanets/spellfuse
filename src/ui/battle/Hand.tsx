import { motion } from 'motion/react';
import type { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import type { CardInst } from '../../engine/types';
import { CardView } from '../components/card/CardView';
import { flag } from '../kit';
import { db } from '../store';
import { useBattle } from './BattleContext';
import { CardActions } from './CardActions';
import { handCost, isPlayable } from './chips';
import styles from './Hand.module.css';

/**
 * One hand card. The button is a fixed hit area at the bottom edge; the card face inside
 * it is only visual (it ignores the pointer) and grows to full size on hover, focus or
 * selection. Because the hit area never moves, hovering can't flicker.
 */
function HandCard({ inst, index, count }: { inst: CardInst; index: number; count: number }) {
  const { t } = useTranslation();
  const { game, myTurn, draft, step, selected, spellCands, clickHand, setHover, setCostPreview } =
    useBattle();
  const def = db.cards.get(inst.cardId);
  if (!def) return null;
  const isSel = selected === inst.uid;
  const isPartner = spellCands.includes(inst.uid);
  const inDraft =
    draft && 'uid' in draft
      ? draft.uid === inst.uid
      : draft?.kind === 'fuse' && (draft.a === inst.uid || draft.b === inst.uid);
  const playable = myTurn && !draft && isPlayable(game, inst);
  const cost = handCost(game, inst);
  const point = (on: boolean) => {
    setHover(on ? def.id : null);
    setCostPreview(on ? cost : null);
  };
  const k = index - (count - 1) / 2;
  return (
    // `layout`: when a card leaves, the rest slide together instead of jumping.
    <motion.div
      layout="position"
      transition={{ type: 'spring', stiffness: 400, damping: 36 }}
      className={styles.wrap}
      data-selected={flag(isSel)}
      style={{ '--k': k } as CSSProperties}
    >
      <button
        type="button"
        className={styles.slot}
        data-hand-card={def.id}
        data-playable={flag(playable)}
        data-candidate={flag(isPartner)}
        aria-label={`${def.name}, ${t('card.cost', { n: cost })}`}
        aria-pressed={isSel}
        draggable={myTurn && !draft}
        onDragStart={(e) => e.dataTransfer.setData('text/plain', String(inst.uid))}
        onClick={() => clickHand(inst.uid)}
        onPointerEnter={() => point(true)}
        onPointerLeave={() => point(false)}
        onFocus={() => point(true)}
        onBlur={() => point(false)}
      >
        <div className={styles.face}>
          <CardView
            def={def}
            size="lg"
            cost={cost}
            playable={playable}
            selected={isSel || !!inDraft}
            candidate={isPartner}
            dim={step?.t === 'secondSpell' && !isPartner && !inDraft}
          />
        </div>
      </button>
      {isSel && myTurn && <CardActions inst={inst} def={def} />}
    </motion.div>
  );
}

export function Hand() {
  const { me } = useBattle();
  const n = me.hand.length;
  return (
    <div className={styles.hand} data-testid="hand" style={{ '--n': Math.max(n, 1) } as CSSProperties}>
      {me.hand.map((inst, i) => (
        <HandCard key={inst.uid} inst={inst} index={i} count={n} />
      ))}
    </div>
  );
}
