import type { Screen, Slice } from './types';

export interface NavigationSlice {
  screen: Screen;
  toast: string | null;
  go: (s: Screen) => void;
  showToast: (text: string) => void;
}

export const createNavigationSlice: Slice<NavigationSlice> = (set) => ({
  screen: 'menu',
  toast: null,
  go: (screen) => set({ screen, draft: null, selected: null }),
  showToast: (text) => {
    set({ toast: text });
    setTimeout(() => set((st) => (st.toast === text ? { toast: null } : {})), 2600);
  },
});
