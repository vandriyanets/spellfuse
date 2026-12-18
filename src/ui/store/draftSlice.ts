import { playCue } from '../../audio/engine';
import type { TargetRef } from '../../engine/types';
import { tUi } from '../../i18n/core';
import { assign, type Draft, type DraftField, nextStep, toAction } from '../battle/drafts';
import { db, HUMAN } from './constants';
import type { Slice } from './types';

export interface DraftSlice {
  /** The hand card whose action chips are open. */
  selected: number | null;
  /** The action being built step by step (targets, second spell, Prism, …). */
  draft: Draft | null;
  selectCard: (uid: number | null) => void;
  beginDraft: (draft: Draft) => void;
  fillDraft: (field: DraftField, value: TargetRef | number | string | null) => void;
  updateDraft: (draft: Draft) => void;
  cancelDraft: () => void;
}

export const createDraftSlice: Slice<DraftSlice> = (set, get) => ({
  selected: null,
  draft: null,

  selectCard: (uid) => {
    if (uid !== null) {
      playCue('card.select');
    }
    set({ selected: uid, draft: null });
  },

  /** Start (or continue) a draft; dispatches it as soon as no choice is left. */
  beginDraft: (draft) => {
    set({ draft: draft, selected: null });
    const battle = get().battle;
    if (!battle) {
      return;
    }
    const step = nextStep({ db, state: battle.game, pid: HUMAN, t: tUi }, draft);
    if (!step) {
      const action = toAction(draft);
      if (action) {
        get().dispatch(action);
      } else {
        set({ draft: null });
      }
    } else if (step.kind === 'unit' && !step.candidates.length) {
      set({ draft: null });
      get().showToast(tUi('step.noUnit'));
    }
  },

  fillDraft: (field, value) => {
    const current = get().draft;
    if (current) {
      get().beginDraft(assign(current, field, value));
    }
  },

  updateDraft: (draft) => set({ draft: draft }),

  cancelDraft: () => set({ draft: null, selected: null }),
});
