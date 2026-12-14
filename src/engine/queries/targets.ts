import type { ContentDB } from '../../content/db';
import { type Effect, isPickTarget, type PickTarget } from '../../content/schema';
import type { SourceKind } from '../context';
import { alive, atk, has, heroRef, unitRef } from '../queries/refs';
import { type GameState, other, type PlayerId, type TargetRef, type Unit } from '../types';

export function pickSpecOf(effects: Effect[]) {
  const e = effects.find((x) => isPickTarget(x.target));
  return e ? { target: e.target as PickTarget, filter: effects.find((x) => x.filter)?.filter } : null;
}

export function canAttack(s: GameState, u: Unit) {
  return (
    u.attacksLeft > 0 &&
    !u.frozen &&
    alive(u) &&
    atk(u) > 0 &&
    u.owner === s.active &&
    (u.summonedTurn < s.turn || has(u, 'swift'))
  );
}

/** Valid choices for a picked target. Elusive enemy units can't be chosen by spells, powers or reactions. */
export function pickCandidates(
  db: ContentDB,
  s: GameState,
  pid: PlayerId,
  spec: PickTarget,
  opts: { kind: SourceKind; filter?: Effect['filter']; excludeUid?: number },
): TargetRef[] {
  const me = s.players[pid];
  const op = s.players[other(pid)];
  const ok = (u: Unit) =>
    alive(u) &&
    u.uid !== opts.excludeUid &&
    (opts.filter?.maxCost === undefined || (db.cards.get(u.cardId)?.cost ?? 0) <= opts.filter.maxCost) &&
    (opts.filter?.maxAttack === undefined || atk(u) <= opts.filter.maxAttack) &&
    (!opts.filter?.frozen || u.frozen) &&
    (!opts.filter?.lacks || !has(u, opts.filter.lacks));
  const mine = me.board.filter(ok).map(unitRef);
  const theirs = op.board.filter((u) => ok(u) && !(opts.kind !== 'unit' && has(u, 'elusive'))).map(unitRef);
  switch (spec) {
    case 'any-character':
      return [heroRef(pid), heroRef(op.id), ...mine, ...theirs];
    case 'enemy-character':
      return [heroRef(op.id), ...theirs];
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
function targetsAgainst(s: GameState, enemy: PlayerId, ignoresGuardians: boolean): TargetRef[] {
  const units = s.players[enemy].board.filter(alive);
  const guards = units.filter((u) => has(u, 'guardian'));
  if (guards.length && !ignoresGuardians) return guards.map(unitRef);
  return [heroRef(enemy), ...units.map(unitRef)];
}

export const attackTargets = (s: GameState, attacker: Unit): TargetRef[] =>
  targetsAgainst(s, other(attacker.owner), has(attacker, 'ranged'));

/** A hero attacks with a weapon: once per turn, while the weapon has Attack. */
export function canHeroAttack(s: GameState, pid: PlayerId) {
  const p = s.players[pid];
  return pid === s.active && !!p.weapon && p.weapon.attack > 0 && p.heroAttacksLeft > 0 && p.health > 0;
}

/** A Ranged weapon ignores Guardians. */
export const heroAttackTargets = (s: GameState, pid: PlayerId): TargetRef[] =>
  targetsAgainst(s, other(pid), !!s.players[pid].weapon?.keywords.includes('ranged'));
