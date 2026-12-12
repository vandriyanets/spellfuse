import { type Effect, isPickTarget } from '../content/schema';
import type { Ctx, Source } from './context';
import { alive, findUnit, heroRef, unitRef } from './queries/refs';
import { randInt } from './rng';
import { other, type PlayerId, type PlayerState, type TargetRef, type Unit } from './types';

export function resolveTargets(
  ctx: Ctx,
  e: Effect,
  src: Source,
  picked: TargetRef | undefined,
  pickedPos: { player: PlayerId; index: number } | undefined,
): TargetRef[] {
  const s = ctx.s;
  const me = s.players[src.player];
  const op = s.players[other(src.player)];
  const aliveRefs = (p: PlayerState, except?: number) =>
    p.board.filter((u) => alive(u) && u.uid !== except).map(unitRef);
  const chooseRandom = (pool: TargetRef[], n: number) => {
    const out: TargetRef[] = [];
    const rest = pool.slice();
    while (out.length < n && rest.length) out.push(rest.splice(randInt(s, rest.length), 1)[0]!);
    return out;
  };
  const t = e.target;
  if (!t) return [];
  if (isPickTarget(t)) {
    if (!picked) return [];
    if (picked.kind === 'unit') {
      const f = findUnit(s, picked.uid);
      return f && alive(f.unit) ? [picked] : [];
    }
    return [picked];
  }
  switch (t) {
    case 'self': {
      const f = findUnit(s, src.unitUid);
      return f && alive(f.unit) ? [unitRef(f.unit)] : [];
    }
    case 'enemy-hero':
      return [heroRef(op.id)];
    case 'friendly-hero':
      return [heroRef(me.id)];
    case 'all-enemy-units':
      return aliveRefs(op);
    case 'all-friendly-units':
      return aliveRefs(me);
    case 'all-other-friendly-units':
      return aliveRefs(me, src.unitUid);
    case 'all-units':
      return [...aliveRefs(me), ...aliveRefs(op)];
    case 'all-enemy-characters':
      return [...aliveRefs(op), heroRef(op.id)];
    case 'all-friendly-characters':
      return [heroRef(me.id), ...aliveRefs(me)];
    case 'random-enemy-unit':
      return chooseRandom(aliveRefs(op), e.count ?? 1);
    case 'random-enemy-character':
      return chooseRandom([heroRef(op.id), ...aliveRefs(op)], e.count ?? 1);
    case 'random-other-enemy-unit':
      return chooseRandom(aliveRefs(op, picked?.kind === 'unit' ? picked.uid : undefined), e.count ?? 1);
    case 'neighbours': {
      if (!pickedPos) return [];
      const board = s.players[pickedPos.player].board;
      const cur = picked?.kind === 'unit' ? board.findIndex((u) => u.uid === picked.uid) : -1;
      const i = cur >= 0 ? cur : pickedPos.index;
      return [board[i - 1], board[cur >= 0 ? i + 1 : i]]
        .filter((u): u is Unit => !!u && alive(u) && (picked?.kind !== 'unit' || u.uid !== picked.uid))
        .map(unitRef);
    }
    case 'trigger-unit': {
      const f = findUnit(s, src.triggerUnit);
      return f && alive(f.unit) ? [unitRef(f.unit)] : [];
    }
  }
}
