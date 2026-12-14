import { setAudioLevels } from '../../audio/engine';
import { setMusicLevel } from '../../audio/music';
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
  boardSize: 'md',
  heroSize: 'md',
  sound: 'on',
  volume: 80,
  sfxVolume: 100,
  uiVolume: 70,
  musicVolume: 60,
};

/** Push the sound settings to the audio engine. */
export function applySound(s: Settings) {
  setAudioLevels({
    master: s.volume / 100,
    sfx: s.sfxVolume / 100,
    ui: s.uiVolume / 100,
    muted: s.sound === 'off',
  });
  setMusicLevel(s.musicVolume / 100, s.sound === 'off');
}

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
    applySound(settings);
    if (p.language) {
      applyCardLocale(db, p.language);
      void i18n.changeLanguage(p.language);
    }
    set({ settings });
  },
});
