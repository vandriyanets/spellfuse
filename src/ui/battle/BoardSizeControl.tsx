import { useTranslation } from 'react-i18next';
import { BOARD_SIZES, type BoardSize, type Settings, useStore } from '../store';
import styles from './BoardSizeControl.module.css';

/** The battle's size settings: units on the board, and the heroes (portrait, weapon, hero power). */
type SizeField = 'boardSize' | 'heroSize';

/** Make the units on the board smaller / larger by one of three steps. */
export function stepBoardSize(delta: 1 | -1) {
  const { settings, setSettings } = useStore.getState();
  const current = BOARD_SIZES.indexOf(settings.boardSize);
  const next = BOARD_SIZES[Math.min(BOARD_SIZES.length - 1, Math.max(0, current + delta))];
  if (next && next !== settings.boardSize) {
    setSettings({ boardSize: next });
  }
}

/** Three toggle buttons drawn as growing outlines: cards for the board, portraits for the heroes. */
function SizeControl({ field }: { field: SizeField }) {
  const { t } = useTranslation();
  const size = useStore((state) => state.settings[field]);
  const setSettings = useStore((state) => state.setSettings);
  const label = t(`battle.${field}` as string);
  return (
    <div className={styles.group} role="group" data-field={field} aria-label={label} title={label}>
      {BOARD_SIZES.map((option: BoardSize) => (
        <button
          key={option}
          type="button"
          className={styles.step}
          data-size={option}
          aria-pressed={option === size}
          aria-label={t(`settings.${field}_${option}` as string)}
          onClick={() => setSettings({ [field]: option } as Partial<Settings>)}
        >
          <span />
        </button>
      ))}
    </div>
  );
}

/** Both size controls, side by side. */
export function BoardSizeControl() {
  return (
    <div className={styles.sizes}>
      <SizeControl field="boardSize" />
      <SizeControl field="heroSize" />
    </div>
  );
}
