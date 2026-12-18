import type { Effect } from '../content/schema';
import { BOARD_ESTIMATE, CONTROL_WEIGHT, DAMAGE_WEIGHT } from './weights';

interface ControlTarget {
  effect: Effect;
  target: string;
  count: number;
}

export function freezeValue({ target, count }: ControlTarget): number {
  if (target === 'trigger-unit') {
    return CONTROL_WEIGHT.freezeTriggerUnit;
  }
  if (target === 'all-enemy-units') {
    return CONTROL_WEIGHT.freezeChosen * BOARD_ESTIMATE.enemy * DAMAGE_WEIGHT.allUnitsShare;
  }
  if (target.startsWith('random')) {
    return CONTROL_WEIGHT.freezeRandom * count;
  }
  return CONTROL_WEIGHT.freezeChosen;
}

export function hushValue({ target }: ControlTarget): number {
  if (target === 'all-enemy-units') {
    return CONTROL_WEIGHT.hushOne * BOARD_ESTIMATE.enemy * CONTROL_WEIGHT.hushBoardShare;
  }
  return CONTROL_WEIGHT.hushOne;
}

export function bounceValue({ effect, target }: ControlTarget): number {
  switch (target) {
    case 'all-enemy-units':
      return CONTROL_WEIGHT.bouncePerEnemy * BOARD_ESTIMATE.enemy;
    case 'trigger-unit':
      return CONTROL_WEIGHT.bounceTriggerUnit;
    case 'friendly-unit':
      return CONTROL_WEIGHT.bounceOwnUnit;
    default:
      return effect.filter?.maxCost === undefined
        ? CONTROL_WEIGHT.bounceUnit
        : CONTROL_WEIGHT.bounceFilteredUnit;
  }
}
