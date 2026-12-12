import { AnimatePresence } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { canAttack, unitRef } from '../../engine';
import { UnitView } from '../components/unit/UnitView';
import { flag } from '../kit';
import { useBattle } from './BattleContext';
import styles from './Lanes.module.css';

/** Both boards: the opponent's units above, yours below. */
export function Lanes() {
  const { t } = useTranslation();
  const { game, me, opp, draft, myTurn, isCand, unitCands, dragOver, clickUnit, setHover } = useBattle();
  return (
    <>
      <div className={styles.lane} data-side="theirs" data-testid="lane-theirs">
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
      <div className={styles.lane} data-side="mine" data-testid="lane-mine" data-drop={flag(dragOver)}>
        <AnimatePresence mode="popLayout">
          {me.board.map((u) => (
            <UnitView
              key={u.uid}
              unit={u}
              canAttack={!draft && myTurn && canAttack(game, u)}
              candidate={isCand(unitRef(u)) || unitCands.includes(u.uid)}
              selected={draft?.kind === 'attack' && draft.attacker === u.uid}
              onClick={() => clickUnit(u.uid, true)}
              onHover={setHover}
            />
          ))}
        </AnimatePresence>
        {!me.board.length && <span className={styles.empty}>{t('battle.dropHint')}</span>}
      </div>
    </>
  );
}
