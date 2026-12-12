import { ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { LANGUAGES } from '../../i18n/core';
import { type Settings as S, useStore } from '../store';

function Seg<K extends keyof S>({ field, options }: { field: K; options: S[K][] }) {
  const { t } = useTranslation();
  const value = useStore((s) => s.settings[field]);
  const setSettings = useStore((s) => s.setSettings);
  return (
    <div className="seg" role="group" aria-label={t(`settings.${String(field)}` as string)}>
      {options.map((o) => (
        <button
          key={String(o)}
          type="button"
          aria-pressed={value === o}
          onClick={() => setSettings({ [field]: o } as Partial<S>)}
        >
          {t(`settings.${String(field)}_${String(o)}` as string)}
        </button>
      ))}
    </div>
  );
}

export function SettingsScreen() {
  const { t } = useTranslation();
  const go = useStore((s) => s.go);
  const language = useStore((s) => s.settings.language);
  const setSettings = useStore((s) => s.setSettings);
  return (
    <div className="page" style={{ maxWidth: 720 }}>
      <div className="page-head">
        <button
          type="button"
          className="btn small ghost"
          onClick={() => go('menu')}
          aria-label={t('common.back')}
        >
          <ArrowLeft size={18} />
        </button>
        <h1>{t('settings.title')}</h1>
      </div>
      <div className="panel grid" style={{ padding: 18 }}>
        <label className="row">
          <b style={{ minWidth: 160 }}>{t('settings.language')}</b>
          <select value={language} onChange={(e) => setSettings({ language: e.target.value })}>
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.name}
              </option>
            ))}
          </select>
        </label>
        <div className="row">
          <b style={{ minWidth: 160 }}>{t('settings.aiSpeed')}</b>
          <Seg field="aiSpeed" options={['slow', 'normal', 'fast']} />
        </div>
        <div className="row">
          <b style={{ minWidth: 160 }}>{t('settings.theme')}</b>
          <Seg field="theme" options={['system', 'light', 'dark']} />
        </div>
        <div className="row">
          <b style={{ minWidth: 160 }}>{t('settings.reducedMotion')}</b>
          <Seg field="reducedMotion" options={['system', 'on', 'off']} />
        </div>
        <p className="muted">{t('settings.translateHint')}</p>
      </div>
    </div>
  );
}
