import { AnimatePresence } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { canAttack, unitRef } from '../../engine';
import { UnitView } from '../components/unit/UnitView';
import { flag } from '../kit';
import { useStore } from '../store';
import { startAimDrag } from './aim/startAimDrag';
import { FusionAltar } from './altar/FusionAltar';
import { useBattle } from './BattleContext';
import styles from './Lanes.module.css';

/** Both boards: the opponent's units above, yours below, and the Fusion Altar on the seam. */
export function Lanes() {
  const { t } = useTranslation();
  const { game, me, opp, draft, myTurn, isCand, unitCands, dragOver, clickUnit, setHover } = useBattle();
  const size = useStore((s) => s.settings.boardSize);
  return (
    <>
      <div className={styles.lane} data-side="theirs" data-size={size} data-testid="lane-theirs">
        <AnimatePresence mode="popLayout">
          {opp.board.map((u) => (
            <UnitView
              key={u.uid}
              unit={u}
              enemy
              candidate={isCand(unitRef(u))}
              onClick={() => clickUnit(u.uid, false)}
              onHover={setHover}
            />
          ))}
        </AnimatePresence>
        {!opp.board.length && <span className={styles.empty}>{t('battle.emptyBoard')}</span>}
      </div>
      <div
        className={styles.lane}
        data-side="mine"
        data-size={size}
        data-testid="lane-mine"
        data-drop={flag(dragOver)}
      >
        <FusionAltar />
        <AnimatePresence mode="popLayout">
          {me.board.map((u) => {
            const ready = !draft && myTurn && canAttack(game, u);
            const picked = draft?.kind === 'attack' && draft.attacker === u.uid;
            return (
              <UnitView
                key={u.uid}
                unit={u}
                canAttack={ready}
                candidate={isCand(unitRef(u)) || unitCands.includes(u.uid)}
                selected={picked}
                onClick={() => clickUnit(u.uid, true)}
                onPointerDown={
                  ready || picked ? (e) => startAimDrag(e, { kind: 'attack', attacker: u.uid }) : undefined
                }
                onHover={setHover}
              />
            );
          })}
        </AnimatePresence>
        {!me.board.length && <span className={styles.empty}>{t('battle.dropHint')}</span>}
      </div>
    </>
  );
}
