import { create } from 'zustand';
import type { TargetRef } from '../../../engine/types';

export interface Point {
  x: number;
  y: number;
}

/** What the drag does on release: strike (red) or cast a hero power (blue). */
export type AimMode = 'attack' | 'cast';

/**
 * A drag-to-target in progress. Kept out of the battle controller so a pointer move only
 * re-renders the arrow, and each unit/hero re-renders only when it becomes (un)aimed.
 */
interface AimState {
  /** Center of the attacker / hero power, where the arrow starts (viewport px). */
  from: Point | null;
  /** The pointer (viewport px). */
  to: Point | null;
  /** The valid target under the pointer, as a `targetKey`. */
  aim: string | null;
  mode: AimMode;
}

export const useAim = create<AimState>(() => ({ from: null, to: null, aim: null, mode: 'attack' }));

/** The `data-target` value of a unit or hero: "unit:12", "hero:1". */
export const targetKey = (ref: TargetRef): string =>
  ref.kind === 'unit' ? `unit:${ref.uid}` : `hero:${ref.player}`;

/** How a unit or hero with this key is being aimed at right now ("attack" / "cast"), if at all. */
export const useAimedAt = (key: string) => useAim((state) => (state.aim === key ? state.mode : undefined));
