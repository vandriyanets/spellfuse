import type { TargetRef } from '../../../engine/types';

/** An action the player is building step by step in the UI. `null` = skipped/none. */
export type Draft =
  | { kind: 'playUnit'; uid: number; slot?: number; target?: TargetRef | null }
  | { kind: 'castSpell'; uid: number; overcharge: boolean; target?: TargetRef | null }
  | {
      kind: 'fuse';
      a: number;
      b?: number;
      overA: boolean;
      overB: boolean;
      ta?: TargetRef | null;
      tb?: TargetRef | null;
      prism?: string;
      tr?: TargetRef | null;
      confirmed?: boolean;
    }
  | { kind: 'infuse'; uid: number; unit?: number; prism?: string; tr?: TargetRef | null }
  | { kind: 'heroPower'; target?: TargetRef | null }
  | { kind: 'attack'; attacker: number; target?: TargetRef | null }
  | { kind: 'equip'; uid: number; target?: TargetRef | null }
  | { kind: 'heroAttack'; target?: TargetRef | null };

export type Step =
  | { t: 'target'; field: string; prompt: string; candidates: TargetRef[]; optional: boolean }
  | { t: 'secondSpell'; prompt: string; candidates: number[] }
  | { t: 'unit'; prompt: string; candidates: number[] }
  | { t: 'prism'; prompt: string }
  | { t: 'confirm'; prompt: string };
