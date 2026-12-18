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
  const { game, me, opp, draft, myTurn, isCandidate, unitCandidates, dragOver, clickUnit, setHover } =
    useBattle();
  const size = useStore((state) => state.settings.boardSize);
  return (
    <>
      <div className={styles.lane} data-side="theirs" data-size={size} data-testid="lane-theirs">
        <AnimatePresence mode="popLayout">
          {opp.board.map((unit) => (
            <UnitView
              key={unit.uid}
              unit={unit}
              enemy
              candidate={isCandidate(unitRef(unit))}
              onClick={() => clickUnit(unit.uid, false)}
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
          {me.board.map((unit) => {
            const ready = !draft && myTurn && canAttack(game, unit);
            const picked = draft?.kind === 'attack' && draft.attacker === unit.uid;
            return (
              <UnitView
                key={unit.uid}
                unit={unit}
                canAttack={ready}
                candidate={isCandidate(unitRef(unit)) || unitCandidates.includes(unit.uid)}
                selected={picked}
                onClick={() => clickUnit(unit.uid, true)}
                onPointerDown={
                  ready || picked
                    ? (event) => startAimDrag(event, { kind: 'attack', attacker: unit.uid })
                    : undefined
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
