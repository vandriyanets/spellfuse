import { setAudioLevels } from '../../audio/engine';
import { setMusicLevel } from '../../audio/music';
import { i18n } from '../../i18n/core';
import { applyCardLocale } from '../cardLocale';
import { loadParsed, save } from '../storage';
import { fromPercent } from '../units';
import { db } from './constants';
import { SavedSettingsSchema } from './savedSchemas';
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
export function applySound(settings: Settings): void {
  setAudioLevels({
    master: fromPercent(settings.volume),
    sfx: fromPercent(settings.sfxVolume),
    ui: fromPercent(settings.uiVolume),
    muted: settings.sound === 'off',
  });
  setMusicLevel(fromPercent(settings.musicVolume), settings.sound === 'off');
}

/** Milliseconds between AI actions, per speed setting. */
export const AI_DELAY = { slow: 1100, normal: 700, fast: 300 };

export const reducedMotion = (settings: Settings) =>
  settings.reducedMotion === 'on' ||
  (settings.reducedMotion === 'system' &&
    globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

export interface SettingsSlice {
  settings: Settings;
  setSettings: (changes: Partial<Settings>) => void;
}

export const createSettingsSlice: Slice<SettingsSlice> = (set, get) => ({
  settings: { ...DEFAULT_SETTINGS, ...loadParsed(KEY, SavedSettingsSchema) },
  setSettings: (changes) => {
    const settings = { ...get().settings, ...changes };
    save(KEY, settings);
    applySound(settings);
    if (changes.language) {
      applyCardLocale(db, changes.language);
      void i18n.changeLanguage(changes.language);
    }
    set({ settings });
  },
});
