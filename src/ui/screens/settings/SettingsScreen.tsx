import { useTranslation } from 'react-i18next';
import { LANGUAGES } from '../../../i18n/core';
import { Muted, Page, Panel, Row, Segmented } from '../../kit';
import { BOARD_SIZES, type Settings, useStore } from '../../store';
import styles from './Settings.module.css';
import { VolumeRow } from './VolumeRow';

type Choice = 'aiSpeed' | 'theme' | 'reducedMotion' | 'boardSize' | 'heroSize' | 'sound';

/** A labelled segmented control for one setting. */
function SettingRow<K extends Choice>({ field, options }: { field: K; options: Settings[K][] }) {
  const { t } = useTranslation();
  const value = useStore((state) => state.settings[field]);
  const setSettings = useStore((state) => state.setSettings);
  const label = t(`settings.${field}` as string);
  return (
    <Row>
      <b className={styles.label}>{label}</b>
      <Segmented
        label={label}
        value={value as string}
        onChange={(chosen) => setSettings({ [field]: chosen } as Partial<Settings>)}
        options={options.map((option) => ({
          value: option as string,
          label: t(`settings.${field}_${option}` as string),
        }))}
      />
    </Row>
  );
}

export function SettingsScreen() {
  const { t } = useTranslation();
  const goTo = useStore((state) => state.goTo);
  const language = useStore((state) => state.settings.language);
  const setSettings = useStore((state) => state.setSettings);
  return (
    <Page title={t('settings.title')} onBack={() => goTo('menu')} maxWidth={720}>
      <Panel padded className={styles.panel} data-stagger>
        <Row>
          <b className={styles.label}>{t('settings.language')}</b>
          <select
            value={language}
            onChange={(event) => setSettings({ language: event.target.value })}
            aria-label={t('settings.language')}
          >
            {LANGUAGES.map((option) => (
              <option key={option.code} value={option.code}>
                {option.name}
              </option>
            ))}
          </select>
        </Row>
        <SettingRow field="sound" options={['on', 'off']} />
        <VolumeRow field="volume" />
        <VolumeRow field="sfxVolume" />
        <VolumeRow field="uiVolume" />
        <VolumeRow field="musicVolume" />
        <SettingRow field="aiSpeed" options={['slow', 'normal', 'fast']} />
        <SettingRow field="theme" options={['system', 'light', 'dark']} />
        <SettingRow field="reducedMotion" options={['system', 'on', 'off']} />
        <SettingRow field="boardSize" options={[...BOARD_SIZES]} />
        <SettingRow field="heroSize" options={[...BOARD_SIZES]} />
        <Muted>{t('settings.translateHint')}</Muted>
      </Panel>
    </Page>
  );
}
