import { Combine } from 'lucide-react';
import { ElementIcon } from '../../components/card/ElementIcon';
import fx from './AltarFx.module.css';
import fxMore from './AltarFxMore.module.css';
import styles from './AltarOrb.module.css';
import { elementColor } from './altarQueries';
import type { AltarView } from './useAltarView';

interface Props {
  view: AltarView;
  label: string;
  /** Whether the combinations list is open (only when it can open). */
  expanded?: boolean;
  onClick: () => void;
  onPeek: (on: boolean) => void;
}

/**
 * The Altar itself: a stone ring with a heart. Idle it breathes; charged it fills with the
 * element and moves like it (AltarFx); spent it shows the fused pair after a two-color burst.
 */
export function AltarOrb({ view, label, expanded, onClick, onPeek }: Props) {
  const { state, charge, fused } = view;
  return (
    <button
      type="button"
      className={styles.orb}
      data-state={state}
      data-el={charge?.element}
      aria-label={label}
      aria-expanded={expanded}
      onClick={onClick}
      onPointerEnter={() => onPeek(true)}
      onPointerLeave={() => onPeek(false)}
      onFocus={() => onPeek(true)}
      onBlur={() => onPeek(false)}
    >
      <span className={styles.ring} />
      <span className={`${fx.fx} ${fxMore.fx}`} />
      {/* Keyed by the waiting card, so a new charge pops in again. */}
      <span className={styles.core} key={charge?.cardId ?? state} data-pair={fused ? '' : undefined}>
        {charge ? (
          <ElementIcon element={charge.element} />
        ) : fused ? (
          <>
            <ElementIcon element={fused.a} style={{ color: elementColor(fused.a) }} />
            <ElementIcon element={fused.b} style={{ color: elementColor(fused.b) }} />
          </>
        ) : (
          <Combine aria-hidden />
        )}
      </span>
      {fused && [fused.a, fused.b].map((el, i) => <span key={i} className={styles.burst} data-el={el} />)}
    </button>
  );
}
