import { i18n } from '../../i18n/core';
import { applyCardLocale } from '../cardLocale';
import { load, save } from '../storage';
import { db } from './constants';
import type { Settings, Slice } from './types';

const KEY = 'spellfuse.settings.v1';
const DEFAULT_SETTINGS: Settings = {
  language: 'en',
  aiSpeed: 'normal',
  theme: 'system',
  reducedMotion: 'system',
};

/** Milliseconds between AI actions, per speed setting. */
export const AI_DELAY = { slow: 1100, normal: 700, fast: 300 };

export const reducedMotion = (s: Settings) =>
  s.reducedMotion === 'on' ||
  (s.reducedMotion === 'system' && globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

export interface SettingsSlice {
  settings: Settings;
  setSettings: (p: Partial<Settings>) => void;
}

export const createSettingsSlice: Slice<SettingsSlice> = (set, get) => ({
  settings: load(KEY, DEFAULT_SETTINGS),
  setSettings: (p) => {
    const settings = { ...get().settings, ...p };
    save(KEY, settings);
    if (p.language) {
      applyCardLocale(db, p.language);
      void i18n.changeLanguage(p.language);
    }
    set({ settings });
  },
});
