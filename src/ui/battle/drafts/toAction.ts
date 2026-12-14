import type { Action, TargetRef } from '../../../engine/types';
import type { Draft } from './types';

const opt = (r: TargetRef | null | undefined) => r ?? undefined;

export function toAction(d: Draft): Action {
  switch (d.kind) {
    case 'playUnit':
      return { type: 'playUnit', uid: d.uid, slot: d.slot, target: opt(d.target) };
    case 'castSpell':
      return { type: 'castSpell', uid: d.uid, overcharge: d.overcharge || undefined, target: opt(d.target) };
    case 'fuse':
      return {
        type: 'fuse',
        a: { uid: d.a, target: opt(d.ta), overcharge: d.overA || undefined },
        b: { uid: d.b!, target: opt(d.tb), overcharge: d.overB || undefined },
        reactionTarget: opt(d.tr),
        prism: d.prism,
      };
    case 'infuse':
      return { type: 'infuse', uid: d.uid, unit: d.unit!, reactionTarget: opt(d.tr), prism: d.prism };
    case 'heroPower':
      return { type: 'heroPower', target: opt(d.target) };
    case 'attack':
      return { type: 'attack', attacker: d.attacker, target: d.target! };
    case 'equip':
      return { type: 'equip', uid: d.uid, target: opt(d.target) };
    case 'heroAttack':
      return { type: 'heroAttack', target: d.target! };
  }
}

/** Fill a step's field on a draft (immutably). */
export function assign(d: Draft, field: string, value: unknown): Draft {
  return { ...d, [field]: value } as Draft;
}
