import type { GameEvent } from '../../engine/types';
import { db, HUMAN } from './constants';
import { presentEvents } from './presentEvents';
import type { Banner, Floater, Slice } from './types';

export interface PresentationSlice {
  floaters: Floater[];
  banner: Banner | null;
  lunge: number | null;
  /** Show the events of the last action: log lines, floating numbers, banner, attack lunge. */
  present: (events: GameEvent[]) => void;
}

let lastId = 1;
const nextId = () => lastId++;

export const createPresentationSlice: Slice<PresentationSlice> = (set, get) => ({
  floaters: [],
  banner: null,
  lunge: null,
  present: (events) => {
    const b = get().battle;
    if (!b) return;
    const p = presentEvents(db, b.game, events, HUMAN, nextId);
    set((st) => ({
      floaters: [...st.floaters, ...p.floaters],
      banner: p.banner ?? st.banner,
      lunge: p.lunge ?? st.lunge,
      battle: st.battle ? { ...st.battle, log: [...st.battle.log, ...p.log].slice(-120) } : st.battle,
    }));
    if (p.floaters.length) {
      const ids = new Set(p.floaters.map((f) => f.id));
      setTimeout(() => set((st) => ({ floaters: st.floaters.filter((f) => !ids.has(f.id)) })), 1400);
    }
    if (p.banner) {
      const id = p.banner.id;
      setTimeout(() => set((st) => (st.banner?.id === id ? { banner: null } : {})), 1800);
    }
    if (p.lunge !== null) setTimeout(() => set({ lunge: null }), 350);
  },
});
