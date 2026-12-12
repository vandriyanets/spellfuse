import type { ContentDB } from '../../content/db';
import type { Effect } from '../../content/schema';
import { pickCandidates, pickSpecOf, type SourceKind } from '../../engine';
import type { GameState, PlayerId, TargetRef } from '../../engine/types';

const HOSTILE = new Set(['damage', 'destroy', 'freeze', 'hush', 'transform']);

/** Rough desirability of a target, used to prune large target lists. */
export function rankTargets(
  s: GameState,
  pid: PlayerId,
  effects: Effect[],
  cands: TargetRef[],
  limit: number,
): TargetRef[] {
  if (cands.length <= limit) return cands;
  const hostile = effects.some(
    (e) => HOSTILE.has(e.do) || (e.do === 'bounce' && e.target !== 'friendly-unit'),
  );
  const score = (t: TargetRef) => {
    if (t.kind === 'hero') return (t.player === pid) === hostile ? -100 : 5;
    const u =
      s.players[0].board.find((x) => x.uid === t.uid) ?? s.players[1].board.find((x) => x.uid === t.uid);
    if (!u) return -100;
    const mine = u.owner === pid;
    const value = u.attack + u.health + u.keywords.length + u.attunement * 2;
    return mine === hostile ? -100 + value : value;
  };
  return cands
    .map((t) => [t, score(t)] as const)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([t]) => t);
}

export function targetsFor(
  db: ContentDB,
  s: GameState,
  pid: PlayerId,
  effects: Effect[],
  kind: SourceKind,
  limit: number,
): (TargetRef | undefined)[] | null {
  const spec = pickSpecOf(effects);
  if (!spec) return [undefined];
  const cands = pickCandidates(db, s, pid, spec.target, { kind, filter: spec.filter });
  if (!cands.length) return kind === 'spell' || kind === 'power' ? null : [undefined];
  return rankTargets(s, pid, effects, cands, limit);
}
