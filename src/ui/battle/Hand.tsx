import { motion } from 'motion/react';
import type { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { reactionFor, reactionKeyFor } from '../../engine';
import type { CardInst } from '../../engine/types';
import { CardView } from '../components/card/CardView';
import { SeasonEmblem } from '../components/season/SeasonEmblem';
import { seasonLive } from '../components/season/seasonInfo';
import { flag } from '../kit';
import { db } from '../store';
import { altarFuseCost } from './altar/altarQueries';
import { FuseMark } from './altar/FuseMark';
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
  const { game, me, myTurn, draft, selected, altarHover, clickHand, setHover, setCostPreview } = useBattle();
  const def = db.cards.get(inst.cardId);
  if (!def) {
    return null;
  }
  const isSel = selected === inst.uid;
  const inDraft = !!draft && 'uid' in draft && draft.uid === inst.uid;
  const playable = myTurn && !draft && isPlayable(game, inst);
  const cost = handCost(game, inst);
  // It can fuse with the spell waiting on the Fusion Altar.
  const altar = myTurn && !draft && altarFuseCost(game, inst) !== null ? me.altar : null;
  const fuseKey = altar && reactionKeyFor(altar.element, def.element);
  const fusesTo = fuseKey && (reactionFor(db, fuseKey)?.name ?? t('altar.prism'));
  // Its "In Winter…" bonus applies right now.
  const live = seasonLive(def, me.season?.current) ? me.season?.current : undefined;
  const point = (pointing: boolean) => {
    setHover(pointing ? def.id : null);
    setCostPreview(pointing ? cost : null);
  };
  /** Distance from the middle of the fan (negative = left). */
  const offset = index - (count - 1) / 2;
  return (
    // `layout`: when a card leaves, the rest slide together instead of jumping.
    <motion.div
      layout="position"
      transition={{ type: 'spring', stiffness: 400, damping: 36 }}
      className={styles.wrap}
      data-selected={flag(isSel)}
      style={{ '--fan-offset': offset } as CSSProperties}
    >
      <button
        type="button"
        className={styles.slot}
        data-hand-card={def.id}
        data-playable={flag(playable)}
        data-fusable={flag(altar)}
        aria-label={[
          def.name,
          t('card.cost', { value: cost }),
          fusesTo && t('altar.fuses', { reaction: fusesTo }),
        ]
          .filter(Boolean)
          .join(', ')}
        aria-pressed={isSel}
        draggable={myTurn && !draft}
        onDragStart={(event) => event.dataTransfer.setData('text/plain', String(inst.uid))}
        onClick={() => clickHand(inst.uid)}
        onPointerEnter={() => point(true)}
        onPointerLeave={() => point(false)}
        onFocus={() => point(true)}
        onBlur={() => point(false)}
      >
        <div className={styles.face} data-season={live}>
          <CardView def={def} size="lg" cost={cost} playable={playable} selected={isSel || inDraft} />
          {altar && <FuseMark altar={altar.element} element={def.element} strong={altarHover === fuseKey} />}
          {live && (
            <span className={styles.seasonMark} title={t('season.live')}>
              <SeasonEmblem season={live} />
            </span>
          )}
        </div>
      </button>
      {isSel && myTurn && <CardActions inst={inst} def={def} />}
    </motion.div>
  );
}

export function Hand() {
  const { me } = useBattle();
  const handSize = me.hand.length;
  return (
    <div
      className={styles.hand}
      data-testid="hand"
      style={{ '--hand-count': Math.max(handSize, 1) } as CSSProperties}
    >
      {me.hand.map((inst, index) => (
        <HandCard key={inst.uid} inst={inst} index={index} count={handSize} />
      ))}
    </div>
  );
}
