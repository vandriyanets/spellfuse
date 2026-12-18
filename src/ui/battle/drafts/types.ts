import type { TargetRef } from '../../../engine/types';

/** An action the player is building step by step in the UI. `null` = skipped/none. */
export type Draft =
  | { kind: 'playUnit'; uid: number; slot?: number; target?: TargetRef | null }
  /** fuse: cast as the second half of a fusion with the spell waiting on the Fusion Altar. */
  | {
      kind: 'castSpell';
      uid: number;
      overcharge: boolean;
      target?: TargetRef | null;
      fuse?: boolean;
      prism?: string;
      reactionTarget?: TargetRef | null;
    }
  | { kind: 'infuse'; uid: number; unit?: number; prism?: string; reactionTarget?: TargetRef | null }
  | { kind: 'heroPower'; target?: TargetRef | null }
  | { kind: 'attack'; attacker: number; target?: TargetRef | null }
  | { kind: 'equip'; uid: number; target?: TargetRef | null }
  | { kind: 'heroAttack'; target?: TargetRef | null };

export type Step =
  | { kind: 'target'; field: TargetField; prompt: string; candidates: TargetRef[]; optional: boolean }
  | { kind: 'unit'; prompt: string; candidates: number[] }
  | { kind: 'prism'; prompt: string };

/** Draft fields a target step fills. */
export type TargetField = 'target' | 'reactionTarget';
/** Every field a step can fill: a target, the unit to infuse, or a Prism choice. */
export type DraftField = TargetField | 'unit' | 'prism';
