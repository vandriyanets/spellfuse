import { boardOf } from '../../content/db';
import { Toast } from '../kit';
import { type Battle, db, useStore } from '../store';
import { AimArrow } from './aim/AimArrow';
import { Banner } from './Banner';
import { BattleProvider, useBattleController } from './BattleContext';
import styles from './BattleScreen.module.css';
import { BoardLayer, boardStyle } from './board/BoardLayer';
import { SeasonLayer } from './board/SeasonLayer';
import { GameOverOverlay } from './GameOverOverlay';
import { Hand } from './Hand';
import { Lanes } from './Lanes';
import { MulliganOverlay } from './MulliganOverlay';
import { PrismPicker } from './PrismPicker';
import { StepPrompt } from './PromptBar';
import { OpponentRow, PlayerRow } from './Rows';
import { Sidebar } from './Sidebar';
import { Stage } from './stage/Stage';
import { useBattleKeys } from './useBattleKeys';

/** The battle table: rows, boards, hand, prompts and overlays, plus the sidebar. */
export function BattleScreen({ battle }: { battle: Battle }) {
  const controller = useBattleController(battle);
  const { draft, selected, myTurn, me, setDragOver, onDrop } = controller;
  const toast = useStore((state) => state.toast);
  const board = boardOf(db, battle.board);
  useBattleKeys(myTurn, !!draft, me.hand);
  return (
    <BattleProvider value={controller}>
      <div className={styles.battle} style={boardStyle(board)}>
        <main
          className={styles.table}
          data-board={board.id}
          data-art={board.art ? '' : undefined}
          onContextMenu={(event) => {
            if (draft || selected) {
              event.preventDefault();
              useStore.getState().cancelDraft();
            }
          }}
          onDragOver={(event) => {
            event.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
        >
          <BoardLayer board={board} />
          <SeasonLayer />
          <OpponentRow />
          <Lanes />
          <PlayerRow />
          <Hand />
          <AimArrow />
          <StepPrompt />
          <PrismPicker />
          <Stage />
          <Banner />
          <MulliganOverlay />
          <GameOverOverlay />
          <Toast text={toast} />
        </main>
        <Sidebar />
      </div>
    </BattleProvider>
  );
}
