import { Toast } from '../kit';
import { type Battle, useStore } from '../store';
import { Banner } from './Banner';
import { BattleProvider, useBattleController } from './BattleContext';
import styles from './BattleScreen.module.css';
import { FusionTray } from './FusionTray';
import { GameOverOverlay } from './GameOverOverlay';
import { Hand } from './Hand';
import { Lanes } from './Lanes';
import { MulliganOverlay } from './MulliganOverlay';
import { PrismPicker } from './PrismPicker';
import { StepPrompt } from './PromptBar';
import { OpponentRow, PlayerRow } from './Rows';
import { Sidebar } from './Sidebar';
import { useBattleKeys } from './useBattleKeys';

/** The battle table: rows, boards, hand, prompts and overlays, plus the sidebar. */
export function BattleScreen({ battle }: { battle: Battle }) {
  const controller = useBattleController(battle);
  const { draft, selected, myTurn, me, setDragOver, onDrop } = controller;
  const toast = useStore((s) => s.toast);
  useBattleKeys(myTurn, !!draft, me.hand);
  return (
    <BattleProvider value={controller}>
      <div className={styles.battle}>
        <main
          className={styles.table}
          onContextMenu={(e) => {
            if (draft || selected) {
              e.preventDefault();
              useStore.getState().cancelDraft();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
        >
          <OpponentRow />
          <Lanes />
          <PlayerRow />
          <Hand />
          <StepPrompt />
          <FusionTray />
          <PrismPicker />
          <Banner />
          <MulliganOverlay />
          <GameOverOverlay />
          {toast && <Toast text={toast} />}
        </main>
        <Sidebar />
      </div>
    </BattleProvider>
  );
}
