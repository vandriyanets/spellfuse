import type { StoreApi } from 'zustand';
import { playCue } from '../../audio/engine';
import { gameCues } from '../../audio/gameCues';
import type { GameEvent, GameState, PlayerId } from '../../engine/types';
import { boardBus, boardSignals } from '../battle/board/signals';
import { FEEDBACK_MS, MAX_QUEUED_SPOTLIGHTS, STAGE_IDLE_CAP_MS } from '../motion';
import { db, HUMAN } from './constants';
import { type Presentation, presentEvents } from './presentEvents';
import type { Banner, Floater, Slice, StageItem, State } from './types';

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

type SetState = StoreApi<State>['setState'];

let lastId = 1;
const nextId = (): number => lastId++;

/** Clears each piece of transient feedback once its time is up. */
function scheduleCleanup(set: SetState, shown: Presentation): void {
  if (shown.floaters.length) {
    const ids = new Set(shown.floaters.map((floater) => floater.id));
    setTimeout(
      () => set((state) => ({ floaters: state.floaters.filter((floater) => !ids.has(floater.id)) })),
      FEEDBACK_MS.floater,
    );
  }
  const bannerId = shown.banner?.id;
  if (bannerId !== undefined) {
    setTimeout(
      () => set((state) => (state.banner?.id === bannerId ? { banner: null } : {})),
      FEEDBACK_MS.banner,
    );
  }
  if (shown.lunge !== null) {
    setTimeout(() => set({ lunge: null }), FEEDBACK_MS.lunge);
  }
  if (shown.heroLunge !== null) {
    setTimeout(() => set({ heroLunge: null }), FEEDBACK_MS.lunge);
  }
}

function waitForIdleStage(api: StoreApi<State>): Promise<void> {
  return new Promise<void>((resolve) => {
    if (!api.getState().stage.length) {
      resolve();
      return;
    }
    const done = () => {
      unsubscribe();
      clearTimeout(cap);
      resolve();
    };
    const unsubscribe = api.subscribe((state) => {
      if (!state.stage.length) {
        done();
      }
    });
    const cap = setTimeout(done, STAGE_IDLE_CAP_MS);
  });
}

export const createPresentationSlice: Slice<PresentationSlice> = (set, get, api) => {
  let timer: ReturnType<typeof setTimeout> | null = null;

  /** Keep a timer running for the spotlight on screen; drop it when its time is up. */
  function advance(): void {
    const head = get().stage[0];
    if (timer || !head) {
      return;
    }
    timer = setTimeout(() => {
      timer = null;
      set((state) => ({ stage: state.stage[0]?.id === head.id ? state.stage.slice(1) : state.stage }));
      advance();
    }, head.ms);
  }

  function present(events: GameEvent[], before: GameState): void {
    const battle = get().battle;
    if (!battle) {
      return;
    }
    const pacing = get().settings.aiSpeed;
    const shown = presentEvents(db, { before, after: battle.game, events }, { human: HUMAN, nextId, pacing });
    for (const call of gameCues(db, events, HUMAN)) {
      playCue(call.cue, { element: call.element, delayMs: call.delayMs });
    }
    boardBus.emit(boardSignals(events, HUMAN));
    set((state) => ({
      floaters: [...state.floaters, ...shown.floaters],
      banner: shown.banner ?? state.banner,
      lunge: shown.lunge ?? state.lunge,
      heroLunge: shown.heroLunge ?? state.heroLunge,
      stage: [...state.stage, ...shown.stage].slice(-MAX_QUEUED_SPOTLIGHTS),
      battle: state.battle
        ? { ...state.battle, history: [...state.battle.history, ...shown.history] }
        : state.battle,
    }));
    advance();
    scheduleCleanup(set, shown);
  }

  return {
    floaters: [],
    banner: null,
    lunge: null,
    heroLunge: null,
    stage: [],
    present,
    whenStageIdle: () => waitForIdleStage(api),
    clearStage: () => {
      if (timer) {
        clearTimeout(timer);
      }
      timer = null;
      set({ stage: [] });
    },
  };
};
