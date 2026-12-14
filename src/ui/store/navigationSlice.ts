import { playCue } from '../../audio/engine';
import type { Screen, Slice } from './types';

export interface NavigationSlice {
  screen: Screen;
  toast: string | null;
  go: (s: Screen) => void;
  showToast: (text: string) => void;
}

export const createNavigationSlice: Slice<NavigationSlice> = (set, get) => ({
  screen: 'menu',
  toast: null,
  go: (screen) => {
    if (screen !== get().screen) playCue('ui.page');
    set({ screen, draft: null, selected: null });
  },
  showToast: (text) => {
    playCue('ui.error');
    set({ toast: text });
    setTimeout(() => set((st) => (st.toast === text ? { toast: null } : {})), 2600);
  },
});
