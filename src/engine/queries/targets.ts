import type { ContentDB } from '../../content/db';
import { type Effect, isPickTarget, type PickTarget } from '../../content/schema';
import type { SourceKind } from '../context';
import { alive, attackOf, has, heroRef, unitRef } from '../queries/refs';
import { type GameState, other, type PlayerId, type TargetRef, type Unit } from '../types';

export interface PickSpec {
  target: PickTarget;
  filter: Effect['filter'];
}

export function pickSpecOf(effects: Effect[]): PickSpec | null {
  const picking = effects.find((effect) => isPickTarget(effect.target));
  if (!picking || !isPickTarget(picking.target)) {
    return null;
  }
  return { target: picking.target, filter: effects.find((effect) => effect.filter)?.filter };
}

export function canAttack(state: GameState, unit: Unit): boolean {
  return (
    unit.attacksLeft > 0 &&
    !unit.frozen &&
    alive(unit) &&
    attackOf(unit) > 0 &&
    unit.owner === state.active &&
    (unit.summonedTurn < state.turn || has(unit, 'swift'))
  );
}

export interface PickOptions {
  /** Which player is choosing. */
  pid: PlayerId;
  /** What kind of card or ability is choosing (Elusive only blocks spells, powers and reactions). */
  kind: SourceKind;
  filter?: Effect['filter'];
  excludeUid?: number;
}

function passesFilter(db: ContentDB, unit: Unit, filter: Effect['filter']): boolean {
  if (!filter) {
    return true;
  }
  if (filter.maxCost !== undefined && (db.cards.get(unit.cardId)?.cost ?? 0) > filter.maxCost) {
    return false;
  }
  if (filter.maxAttack !== undefined && attackOf(unit) > filter.maxAttack) {
    return false;
  }
  if (filter.frozen && !unit.frozen) {
    return false;
  }
  return !(filter.lacks && has(unit, filter.lacks));
}

/** Valid choices for a picked target. Elusive enemy units can't be chosen by spells, powers or reactions. */
export function pickCandidates(
  db: ContentDB,
  state: GameState,
  spec: PickTarget,
  options: PickOptions,
): TargetRef[] {
  const { pid } = options;
  const enemyId = other(pid);
  const choosable = (unit: Unit) =>
    alive(unit) && unit.uid !== options.excludeUid && passesFilter(db, unit, options.filter);
  const hiddenFromChooser = (unit: Unit) => options.kind !== 'unit' && has(unit, 'elusive');
  const mine = state.players[pid].board.filter(choosable).map(unitRef);
  const theirs = state.players[enemyId].board
    .filter((unit) => choosable(unit) && !hiddenFromChooser(unit))
    .map(unitRef);
  switch (spec) {
    case 'any-character':
      return [heroRef(pid), heroRef(enemyId), ...mine, ...theirs];
    case 'enemy-character':
      return [heroRef(enemyId), ...theirs];
    case 'enemy-unit':
      return theirs;
    case 'friendly-unit':
      return mine;
    case 'any-unit':
      return [...mine, ...theirs];
    case 'friendly-character':
      return [heroRef(pid), ...mine];
  }
}

/** What an attack may hit: a Guardian while the enemy has one (unless the attacker ignores Guardians), else anything. */
function targetsAgainst(state: GameState, enemy: PlayerId, ignoresGuardians: boolean): TargetRef[] {
  const units = state.players[enemy].board.filter(alive);
  const guardians = units.filter((unit) => has(unit, 'guardian'));
  if (guardians.length && !ignoresGuardians) {
    return guardians.map(unitRef);
  }
  return [heroRef(enemy), ...units.map(unitRef)];
}

export const attackTargets = (state: GameState, attacker: Unit): TargetRef[] =>
  targetsAgainst(state, other(attacker.owner), has(attacker, 'ranged'));

/** Does the enemy of `pid` have a Guardian that blocks a non-Ranged attack? */
export const enemyHasGuardian = (state: GameState, pid: PlayerId): boolean =>
  state.players[other(pid)].board.some((unit) => alive(unit) && has(unit, 'guardian'));

/** A hero attacks with a weapon: once per turn, while the weapon has Attack. */
export function canHeroAttack(state: GameState, pid: PlayerId): boolean {
  const player = state.players[pid];
  const weaponAttack = player.weapon?.attack ?? 0;
  return pid === state.active && weaponAttack > 0 && player.heroAttacksLeft > 0 && player.health > 0;
}

/** A Ranged weapon ignores Guardians. */
export const heroAttackTargets = (state: GameState, pid: PlayerId): TargetRef[] =>
  targetsAgainst(state, other(pid), !!state.players[pid].weapon?.keywords.includes('ranged'));
