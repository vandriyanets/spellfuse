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
import { RUNE_TONE } from '../styles/palette';
import styles from './ActionRune.module.css';
import { elementColor } from './altar/altarQueries';
import type { ChipKind, ChipSpec } from './chips';
import type { Draft } from './drafts';
import gem from './RuneGem.module.css';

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
const TONE: Record<ChipKind, string> = RUNE_TONE;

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
  const [altarElement, partnerElement] = chip.pair ?? [];
  const colors: Record<string, string> =
    altarElement && partnerElement
      ? {
          '--tone': elementColor(partnerElement),
          '--el-a': elementColor(altarElement),
          '--el-b': elementColor(partnerElement),
        }
      : { '--tone': TONE[chip.kind] };
  const run = (draft?: Draft) => (event: MouseEvent) => {
    event.stopPropagation();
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
        <span className={gem.gem}>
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
