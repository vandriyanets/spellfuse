import { playCue } from '../../audio/engine';
import { tu } from '../../i18n/core';
import { assign, type Draft, nextStep, toAction } from '../battle/drafts';
import { db, HUMAN } from './constants';
import type { Slice } from './types';

export interface DraftSlice {
  /** The hand card whose action chips are open. */
  selected: number | null;
  /** The action being built step by step (targets, second spell, Prism, …). */
  draft: Draft | null;
  selectCard: (uid: number | null) => void;
  beginDraft: (d: Draft) => void;
  fillDraft: (field: string, value: unknown) => void;
  updateDraft: (d: Draft) => void;
  cancelDraft: () => void;
}

export const createDraftSlice: Slice<DraftSlice> = (set, get) => ({
  selected: null,
  draft: null,

  selectCard: (uid) => {
    if (uid !== null) playCue('card.select');
    set({ selected: uid, draft: null });
  },

  /** Start (or continue) a draft; dispatches it as soon as no choice is left. */
  beginDraft: (d) => {
    set({ draft: d, selected: null });
    const b = get().battle;
    if (!b) return;
    const step = nextStep(db, b.game, HUMAN, d, tu);
    if (!step) get().dispatch(toAction(d));
    else if (step.t === 'secondSpell' && !step.candidates.length) {
      set({ draft: null });
      get().showToast(tu('step.noPartner'));
    } else if (step.t === 'unit' && !step.candidates.length) {
      set({ draft: null });
      get().showToast(tu('step.noUnit'));
    }
  },

  fillDraft: (field, value) => {
    const d = get().draft;
    if (d) get().beginDraft(assign(d, field, value));
  },

  updateDraft: (d) => set({ draft: d }),

  cancelDraft: () => set({ draft: null, selected: null }),
});
