import { playCue } from '../../audio/engine';
import { FEEDBACK_MS } from '../motion';
import type { Screen, Slice } from './types';

export interface NavigationSlice {
  screen: Screen;
  toast: string | null;
  goTo: (screen: Screen) => void;
  showToast: (text: string) => void;
}

export const createNavigationSlice: Slice<NavigationSlice> = (set, get) => ({
  screen: 'menu',
  toast: null,
  goTo: (screen) => {
    if (screen !== get().screen) {
      playCue('ui.page');
    }
    set({ screen, draft: null, selected: null });
  },
  showToast: (text) => {
    playCue('ui.error');
    set({ toast: text });
    setTimeout(() => set((state) => (state.toast === text ? { toast: null } : {})), FEEDBACK_MS.toast);
  },
});
