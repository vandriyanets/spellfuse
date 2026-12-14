import { CUE_IDS } from '../audio/cues';
import { playCue } from '../audio/engine';
import type { BoardSignal } from '../content/schema';
import type { PlayerId, Unit } from '../engine/types';
import { boardBus } from './battle/board/signals';
import { db, useStore } from './store';

/**
 * Test hooks, exposed as window.spellfuse only when the URL contains ?debug.
 * Used by scripts/smoke.ts to set up exact situations.
 */
export function installDebug() {
  if (!new URLSearchParams(location.search).has('debug')) return;
  const edit = (fn: (g: NonNullable<ReturnType<typeof useStore.getState>['battle']>['game']) => void) => {
    const b = useStore.getState().battle;
    if (!b) return;
    const g = structuredClone(b.game);
    fn(g);
    useStore.setState({ battle: { ...b, game: g } });
  };
  (window as unknown as Record<string, unknown>).spellfuse = {
    useStore,
    /** Sound check: spellfuse.playCue('hit') or spellfuse.playAll() to hear every sound in turn. */
    playCue,
    cues: CUE_IDS,
    playAll: (gapMs = 900) => {
      for (const [i, id] of CUE_IDS.entries()) setTimeout(() => playCue(id), i * gapMs);
    },
    /** Battlefield check: open with ?debug&board=dungeon, then spellfuse.boardSignal('impact'). */
    boardSignal: (s: BoardSignal) => boardBus.emit([s]),
    setHand: (pid: PlayerId, ids: string[]) =>
      edit((g) => {
        g.players[pid].hand = ids.map((cardId) => ({ uid: g.nextUid++, cardId }));
      }),
    setMana: (pid: PlayerId, n: number) =>
      edit((g) => {
        g.players[pid].mana = n;
        g.players[pid].maxMana = Math.max(g.players[pid].maxMana, n);
      }),
    /** Overcharge state: crystals locked this turn and next turn. */
    setLocks: (pid: PlayerId, locked: number, lockNext: number) =>
      edit((g) => {
        const p = g.players[pid];
        p.locked = locked;
        p.lockNext = lockNext;
        p.mana = Math.min(p.mana, p.maxMana - locked);
      }),
    addUnit: (pid: PlayerId, cardId: string) =>
      edit((g) => {
        const def = db.cards.get(cardId)!;
        const u: Unit = {
          uid: g.nextUid++,
          cardId,
          owner: pid,
          attack: def.attack ?? 0,
          health: def.health ?? 1,
          maxHealth: def.health ?? 1,
          keywords: [...(def.keywords ?? [])],
          attunement: def.attunement ?? 0,
          effects: def.effects,
          infusions: [],
          ascended: false,
          hushed: false,
          frozen: false,
          frozenTurn: 0,
          attacksLeft: 1,
          summonedTurn: 0,
          mods: [],
        };
        g.players[pid].board.push(u);
      }),
    clearBoard: (pid: PlayerId) =>
      edit((g) => {
        g.players[pid].board = [];
      }),
    health: (pid: PlayerId) => useStore.getState().battle?.game.players[pid].health,
    clearGlyphs: (pid: PlayerId) =>
      edit((g) => {
        g.players[pid].glyphs = [];
      }),
  };
}
