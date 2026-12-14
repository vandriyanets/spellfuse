import { playCue } from '../../audio/engine';
import { gameCues } from '../../audio/gameCues';
import type { GameEvent, GameState, PlayerId } from '../../engine/types';
import { boardBus, boardSignals } from '../battle/board/signals';
import { db, HUMAN } from './constants';
import { presentEvents } from './presentEvents';
import type { Banner, Floater, Slice, StageItem } from './types';

export interface PresentationSlice {
  floaters: Floater[];
  banner: Banner | null;
  lunge: number | null;
  heroLunge: PlayerId | null;
  /** Spotlights waiting for the table; the first one is on screen. */
  stage: StageItem[];
  /** Show the events of the last action: history, spotlights, floating numbers, banner, lunge. */
  present: (events: GameEvent[], before: GameState) => void;
  /** Resolves once every queued spotlight has played (the AI waits for this between moves). */
  whenStageIdle: () => Promise<void>;
  clearStage: () => void;
}

let lastId = 1;
const nextId = () => lastId++;
/** Never let a stuck spotlight hold up the game for long. */
const IDLE_CAP_MS = 4000;

export const createPresentationSlice: Slice<PresentationSlice> = (set, get, api) => {
  let timer: ReturnType<typeof setTimeout> | null = null;

  /** Keep a timer running for the spotlight on screen; drop it when its time is up. */
  function advance() {
    if (timer) return;
    const head = get().stage[0];
    if (!head) return;
    timer = setTimeout(() => {
      timer = null;
      set((st) => ({ stage: st.stage[0]?.id === head.id ? st.stage.slice(1) : st.stage }));
      advance();
    }, head.ms);
  }

  return {
    floaters: [],
    banner: null,
    lunge: null,
    heroLunge: null,
    stage: [],

    present: (events, before) => {
      const b = get().battle;
      if (!b) return;
      const pace = get().settings.aiSpeed;
      const p = presentEvents(db, before, b.game, events, HUMAN, nextId, pace);
      for (const c of gameCues(db, events, HUMAN)) playCue(c.cue, { element: c.element, delayMs: c.delayMs });
      boardBus.emit(boardSignals(events, HUMAN));
      set((st) => ({
        floaters: [...st.floaters, ...p.floaters],
        banner: p.banner ?? st.banner,
        lunge: p.lunge ?? st.lunge,
        heroLunge: p.heroLunge ?? st.heroLunge,
        // Too many queued spotlights (a long AI combo): keep only the latest few.
        stage: [...st.stage, ...p.stage].slice(-4),
        battle: st.battle ? { ...st.battle, history: [...st.battle.history, ...p.history] } : st.battle,
      }));
      advance();
      if (p.floaters.length) {
        const ids = new Set(p.floaters.map((f) => f.id));
        setTimeout(() => set((st) => ({ floaters: st.floaters.filter((f) => !ids.has(f.id)) })), 1400);
      }
      if (p.banner) {
        const id = p.banner.id;
        setTimeout(() => set((st) => (st.banner?.id === id ? { banner: null } : {})), 1800);
      }
      if (p.lunge !== null) setTimeout(() => set({ lunge: null }), 350);
      if (p.heroLunge !== null) setTimeout(() => set({ heroLunge: null }), 350);
    },

    whenStageIdle: () =>
      new Promise<void>((resolve) => {
        if (!get().stage.length) return resolve();
        const done = () => {
          unsub();
          clearTimeout(cap);
          resolve();
        };
        const unsub = api.subscribe((s) => {
          if (!s.stage.length) done();
        });
        const cap = setTimeout(done, IDLE_CAP_MS);
      }),

    clearStage: () => {
      if (timer) clearTimeout(timer);
      timer = null;
      set({ stage: [] });
    },
  };
};
