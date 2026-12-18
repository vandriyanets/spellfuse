import type { Action, TargetRef } from '../../../engine/types';
import type { Draft, DraftField } from './types';

const optional = (ref: TargetRef | null | undefined): TargetRef | undefined => ref ?? undefined;

/** The engine action of a finished draft, or null when a required choice is still missing. */
export function toAction(draft: Draft): Action | null {
  switch (draft.kind) {
    case 'playUnit':
      return { type: 'playUnit', uid: draft.uid, slot: draft.slot, target: optional(draft.target) };
    case 'castSpell': {
      const fused = draft.fuse
        ? { fuse: true, prism: draft.prism, reactionTarget: optional(draft.reactionTarget) }
        : {};
      return {
        type: 'castSpell',
        uid: draft.uid,
        overcharge: draft.overcharge || undefined,
        target: optional(draft.target),
        ...fused,
      };
    }
    case 'infuse':
      return draft.unit === undefined
        ? null
        : {
            type: 'infuse',
            uid: draft.uid,
            unit: draft.unit,
            reactionTarget: optional(draft.reactionTarget),
            prism: draft.prism,
          };
    case 'heroPower':
      return { type: 'heroPower', target: optional(draft.target) };
    case 'attack':
      return draft.target ? { type: 'attack', attacker: draft.attacker, target: draft.target } : null;
    case 'equip':
      return { type: 'equip', uid: draft.uid, target: optional(draft.target) };
    case 'heroAttack':
      return draft.target ? { type: 'heroAttack', target: draft.target } : null;
  }
}

/** Fill a step's field on a draft (immutably). */
export function assign(draft: Draft, field: DraftField, value: TargetRef | number | string | null): Draft {
  // nextStep only asks for fields the draft's kind has, so the patched object is still that kind of draft.
  return { ...draft, [field]: value } as Draft;
}
