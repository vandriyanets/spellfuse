import {
  Combine,
  Droplets,
  Hexagon,
  type LucideIcon,
  Sparkles,
  Sword,
  WandSparkles,
  Zap,
} from 'lucide-react';
import type { CSSProperties, MouseEvent } from 'react';
import { ElementIcon } from '../components/card/ElementIcon';
import { flag } from '../kit';
import styles from './ActionRune.module.css';
import { elementColor } from './altar/altarQueries';
import type { ChipKind, ChipSpec } from './chips';
import type { Draft } from './drafts';

/** The same icons as the battle history uses for these actions. */
const ICON: Record<ChipKind, LucideIcon> = {
  play: Sparkles,
  cast: WandSparkles,
  overcharge: Zap,
  fuse: Combine,
  infuse: Droplets,
  equip: Sword,
  glyph: Hexagon,
};

/** Each action's sigil color (Fuse takes the colors of its pair instead). */
const TONE: Record<ChipKind, string> = {
  play: '#5f9e4a',
  cast: '#8a67b4',
  overcharge: '#d99a2b',
  fuse: '#c99a3d',
  infuse: '#3489a8',
  equip: '#8d8f99',
  glyph: '#6b6f8a',
};

interface Props {
  chip: ChipSpec;
  /** Starts the action (no draft: set the glyph). */
  onRun: (draft?: Draft) => void;
  /** Previews the rune's cost on the mana bar (null clears it). */
  onPreview: (cost: number | null) => void;
}

/** One action above a selected hand card: a sigil, its name, a short note and the mana gem. */
export function ActionRune({ chip, onRun, onPreview }: Props) {
  const Icon = ICON[chip.kind];
  const sub = chip.disabled ?? chip.note;
  const [a, b] = chip.pair ?? [];
  const colors: Record<string, string> =
    a && b
      ? { '--tone': elementColor(b), '--el-a': elementColor(a), '--el-b': elementColor(b) }
      : { '--tone': TONE[chip.kind] };
  const run = (draft?: Draft) => (e: MouseEvent) => {
    e.stopPropagation();
    onPreview(null);
    onRun(draft);
  };
  return (
    <div
      className={styles.rune}
      data-kind={chip.kind}
      data-primary={flag(chip.primary)}
      data-off={flag(chip.disabled)}
      style={colors as CSSProperties}
    >
      <button
        type="button"
        className={styles.main}
        disabled={!!chip.disabled}
        aria-label={chip.aria}
        title={sub}
        onClick={run(chip.draft)}
        onPointerEnter={() => onPreview(chip.cost)}
        onPointerLeave={() => onPreview(null)}
      >
        <span className={styles.sigil}>
          {chip.pair ? (
            <>
              <ElementIcon element={chip.pair[0]} />
              <ElementIcon element={chip.pair[1]} />
            </>
          ) : (
            <Icon aria-hidden />
          )}
        </span>
        <span className={styles.text}>
          <b>{chip.label}</b>
          {sub && <small>{sub}</small>}
        </span>
        <span className={styles.gem}>
          {chip.was !== undefined && chip.was !== chip.cost && <s>{chip.was}</s>}
          {chip.cost}
        </span>
      </button>
      {chip.alt && (
        <button
          type="button"
          className={styles.alt}
          disabled={!!chip.alt.disabled}
          aria-label={chip.alt.aria}
          title={chip.alt.disabled ?? chip.alt.aria}
          onClick={run(chip.alt.draft)}
        >
          <Zap aria-hidden />
        </button>
      )}
    </div>
  );
}
