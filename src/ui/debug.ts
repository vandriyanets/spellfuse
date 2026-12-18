import { CUE_IDS } from '../audio/cues';
import { playCue } from '../audio/engine';
import { cardOf } from '../content/db';
import type { BoardSignal } from '../content/schema';
import { makeUnit } from '../engine/primitives';
import type { GameState, PlayerId } from '../engine/types';
import { boardBus } from './battle/board/signals';
import { db, useStore } from './store';

declare global {
  interface Window {
    /** Test hooks (see installDebug). */
    spellfuse?: Record<string, unknown>;
  }
}

/** Gap between sounds in playAll(), unless one is given. */
const CUE_GAP_MS = 900;

/** Changes a copy of the running battle's state and puts it back in the store. */
function editGame(change: (game: GameState) => void): void {
  const battle = useStore.getState().battle;
  if (!battle) {
    return;
  }
  const game = structuredClone(battle.game);
  change(game);
  useStore.setState({ battle: { ...battle, game } });
}

/** Sound check: spellfuse.playCue('hit') or spellfuse.playAll() to hear every sound in turn. */
const soundHooks = {
  playCue,
  cues: CUE_IDS,
  playAll: (gapMs = CUE_GAP_MS) => {
    for (const [index, id] of CUE_IDS.entries()) {
      setTimeout(() => playCue(id), index * gapMs);
    }
  },
  /** Battlefield check: open with ?debug&board=dungeon, then spellfuse.boardSignal('impact'). */
  boardSignal: (signal: BoardSignal) => boardBus.emit([signal]),
};

const playerHooks = {
  setHand: (pid: PlayerId, ids: string[]) =>
    editGame((game) => {
      game.players[pid].hand = ids.map((cardId) => ({ uid: game.nextUid++, cardId }));
    }),
  setMana: (pid: PlayerId, mana: number) =>
    editGame((game) => {
      game.players[pid].mana = mana;
      game.players[pid].maxMana = Math.max(game.players[pid].maxMana, mana);
    }),
  /** Overcharge state: crystals locked this turn and next turn. */
  setLocks: (pid: PlayerId, locked: number, lockNext: number) =>
    editGame((game) => {
      const player = game.players[pid];
      player.locked = locked;
      player.lockNext = lockNext;
      player.mana = Math.min(player.mana, player.maxMana - locked);
    }),
  health: (pid: PlayerId) => useStore.getState().battle?.game.players[pid].health,
  clearGlyphs: (pid: PlayerId) =>
    editGame((game) => {
      game.players[pid].glyphs = [];
    }),
};

const boardHooks = {
  /** A unit that can attack at once (as if it had been on the board since turn 0). */
  addUnit: (pid: PlayerId, cardId: string) =>
    editGame((game) => {
      const unit = makeUnit({ db, state: game, events: [], depth: 0 }, cardOf(db, cardId), pid);
      game.players[pid].board.push({ ...unit, summonedTurn: 0 });
    }),
  clearBoard: (pid: PlayerId) =>
    editGame((game) => {
      game.players[pid].board = [];
    }),
};

/**
 * Test hooks, exposed as window.spellfuse only when the URL contains ?debug.
 * Used by scripts/smoke/index.ts to set up exact situations.
 */
export function installDebug(): void {
  if (!new URLSearchParams(location.search).has('debug')) {
    return;
  }
  window.spellfuse = { useStore, ...soundHooks, ...playerHooks, ...boardHooks };
}
