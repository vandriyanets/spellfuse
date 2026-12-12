import { costOf, spellCost } from '../../engine';
import type { CardInst } from '../../engine/types';
import { CardView } from '../components/card/CardView';
import { flag } from '../kit';
import { db } from '../store';
import { useBattle } from './BattleContext';
import { CardActions } from './CardActions';
import { isPlayable } from './chips';
import styles from './Hand.module.css';

/** Overlap the cards more as the hand fills up. */
const spacing = (n: number) => (n <= 6 ? 4 : n <= 8 ? -10 : -20);

function HandCard({ inst }: { inst: CardInst }) {
  const { game, me, myTurn, draft, step, selected, spellCands, clickHand, setHover } = useBattle();
  const def = db.cards.get(inst.cardId);
  if (!def) return null;
  const isSel = selected === inst.uid;
  const isPartner = spellCands.includes(inst.uid);
  const inDraft =
    draft && 'uid' in draft
      ? draft.uid === inst.uid
      : draft?.kind === 'fuse' && (draft.a === inst.uid || draft.b === inst.uid);
  return (
    <div
      className={styles.slot}
      data-selected={flag(isSel)}
      style={{ margin: `0 ${spacing(me.hand.length)}px` }}
      draggable={myTurn && !draft}
      onDragStart={(e) => e.dataTransfer.setData('text/plain', String(inst.uid))}
    >
      {isSel && myTurn && <CardActions inst={inst} def={def} />}
      <CardView
        def={def}
        size="sm"
        cost={def.type === 'spell' ? spellCost(db, me, inst) : costOf(db, inst)}
        playable={myTurn && !draft && isPlayable(game, inst)}
        selected={isSel || !!inDraft}
        candidate={isPartner}
        dim={step?.t === 'secondSpell' && !isPartner && !inDraft}
        onClick={() => clickHand(inst.uid)}
        onMouseEnter={() => setHover(def.id)}
        onMouseLeave={() => setHover(null)}
      />
    </div>
  );
}

export function Hand() {
  const { me } = useBattle();
  return (
    <div className={styles.hand} data-testid="hand">
      {me.hand.map((inst) => (
        <HandCard key={inst.uid} inst={inst} />
      ))}
    </div>
  );
}
