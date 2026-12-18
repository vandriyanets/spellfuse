import type { ContentDB } from '../../content/db';
import type { Effect } from '../../content/schema';
import { findUnit, pickCandidates, pickSpecOf, type SourceKind } from '../../engine';
import type { GameState, PlayerId, TargetRef } from '../../engine/types';

const HOSTILE = new Set(['damage', 'destroy', 'freeze', 'hush', 'transform']);

/** Rank given to a target on the wrong side (an ally for a hostile effect, an enemy for a kind one). */
const WRONG_SIDE = -100;
/** A hero is worth about a mid-sized unit as a target. */
const HERO_TARGET_VALUE = 5;
/** Attunement makes a unit a juicier target. */
const ATTUNEMENT_TARGET_WEIGHT = 2;

export interface TargetRequest {
  pid: PlayerId;
  effects: Effect[];
  kind: SourceKind;
  /** Keep only this many of the best targets. */
  limit: number;
}

function targetRank(state: GameState, pid: PlayerId, hostile: boolean, target: TargetRef): number {
  if (target.kind === 'hero') {
    return (target.player === pid) === hostile ? WRONG_SIDE : HERO_TARGET_VALUE;
  }
  const unit = findUnit(state, target.uid)?.unit;
  if (!unit) {
    return WRONG_SIDE;
  }
  const value = unit.attack + unit.health + unit.keywords.length + unit.attunement * ATTUNEMENT_TARGET_WEIGHT;
  const mine = unit.owner === pid;
  return mine === hostile ? WRONG_SIDE + value : value;
}

/** Rough desirability of a target, used to prune large target lists. */
export function rankTargets(state: GameState, request: TargetRequest, candidates: TargetRef[]): TargetRef[] {
  if (candidates.length <= request.limit) {
    return candidates;
  }
  const hostile = request.effects.some(
    (effect) => HOSTILE.has(effect.do) || (effect.do === 'bounce' && effect.target !== 'friendly-unit'),
  );
  return candidates
    .map((target) => ({ target, rank: targetRank(state, request.pid, hostile, target) }))
    .sort((left, right) => right.rank - left.rank)
    .slice(0, request.limit)
    .map(({ target }) => target);
}

/**
 * The targets worth trying for a card's picked target: `[undefined]` when it picks nothing,
 * null when a spell or power has nothing it could pick (so it can't be played).
 */
export function targetsFor(
  db: ContentDB,
  state: GameState,
  request: TargetRequest,
): (TargetRef | undefined)[] | null {
  const spec = pickSpecOf(request.effects);
  if (!spec) {
    return [undefined];
  }
  const { pid, kind } = request;
  const candidates = pickCandidates(db, state, spec.target, { pid, kind, filter: spec.filter });
  if (!candidates.length) {
    return kind === 'spell' || kind === 'power' ? null : [undefined];
  }
  return rankTargets(state, request, candidates);
}
