import type { PlayerId, Unit } from '../engine/types';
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
    setHand: (pid: PlayerId, ids: string[]) =>
      edit((g) => {
        g.players[pid].hand = ids.map((cardId) => ({ uid: g.nextUid++, cardId }));
      }),
    setMana: (pid: PlayerId, n: number) =>
      edit((g) => {
        g.players[pid].mana = n;
        g.players[pid].maxMana = Math.max(g.players[pid].maxMana, n);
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
