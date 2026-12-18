import i18next from 'i18next';
import enRules from './locales/en/rules.json';
import enUi from './locales/en/ui.json';
import plRules from './locales/pl/rules.json';
import plUi from './locales/pl/ui.json';
import ruRules from './locales/ru/rules.json';
import ruUi from './locales/ru/ui.json';

export const LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'ru', name: 'Русский' },
  { code: 'pl', name: 'Polski' },
] as const;

/** Framework-free i18n instance shared by the UI, the rules-text generator and the Node scripts. */
export const i18n = i18next.createInstance();
void i18n.init({
  lng: 'en',
  fallbackLng: 'en',
  ns: ['ui', 'rules'],
  defaultNS: 'ui',
  resources: {
    en: { ui: enUi, rules: enRules },
    ru: { ui: ruUi, rules: ruRules },
    pl: { ui: plUi, rules: plRules },
  },
  interpolation: { escapeValue: false },
  initAsync: false,
  returnNull: false,
});

/** A translate function: react-i18next's `t`, or `tRules` / `tUi` outside React. */
export type Translate = (key: string, options?: Record<string, unknown>) => string;

// i18next types `t` by its resources; keys here are dynamic, and returnNull is off, so it is a string.
export const tRules: Translate = (key, opts) => i18n.t(key, { ns: 'rules', ...opts }) as string;
export const tUi: Translate = (key, opts) => i18n.t(key, { ns: 'ui', ...opts }) as string;
