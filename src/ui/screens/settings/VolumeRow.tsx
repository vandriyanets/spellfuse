import { useTranslation } from 'react-i18next';
import type { CueId } from '../../../audio/cues';
import { playCue } from '../../../audio/engine';
import { Row } from '../../kit';
import { useStore } from '../../store';
import styles from './Settings.module.css';

type Field = 'volume' | 'sfxVolume' | 'uiVolume' | 'musicVolume';
/** A sample played on release, so the new level can be heard (music is heard as it plays). */
const SAMPLE: Partial<Record<Field, CueId>> = { volume: 'card.play', sfxVolume: 'hit', uiVolume: 'ui.click' };

/** A volume slider (0–100) for one sound bus. */
export function VolumeRow({ field }: { field: Field }) {
  const { t } = useTranslation();
  const value = useStore((state) => state.settings[field]);
  const off = useStore((state) => state.settings.sound === 'off');
  const setSettings = useStore((state) => state.setSettings);
  const label = t(`settings.${field}`);
  const sample = () => {
    const cue = SAMPLE[field];
    if (cue) {
      playCue(cue);
    }
  };
  return (
    <Row>
      <b className={styles.label}>{label}</b>
      <input
        type="range"
        className={styles.range}
        min={0}
        max={100}
        step={5}
        value={value}
        disabled={off}
        aria-label={label}
        onChange={(event) => setSettings({ [field]: Number(event.target.value) })}
        onPointerUp={sample}
        onKeyUp={sample}
      />
      <span className={styles.value}>{value}%</span>
    </Row>
  );
}
