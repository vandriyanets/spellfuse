import { type Effect, isPickTarget } from '../content/schema';
import type { Ctx, Source } from './context';
import { alive, findUnit, heroRef, unitRef } from './queries/refs';
import { randInt } from './rng';
import { type GameState, other, type PlayerId, type PlayerState, type TargetRef, type Unit } from './types';

/** Where the picked unit stood when the card was played (its neighbours are found from there). */
export interface BoardPosition {
  player: PlayerId;
  index: number;
}

export interface Pick {
  picked: TargetRef | undefined;
  pickedPos: BoardPosition | undefined;
}

const livingRefs = (player: PlayerState, exceptUid?: number): TargetRef[] =>
  player.board.filter((unit) => alive(unit) && unit.uid !== exceptUid).map(unitRef);

function chooseRandom(state: GameState, pool: TargetRef[], count: number): TargetRef[] {
  const chosen: TargetRef[] = [];
  const rest = pool.slice();
  while (chosen.length < count && rest.length) {
    chosen.push(...rest.splice(randInt(state, rest.length), 1));
  }
  return chosen;
}

const livingUnitRef = (state: GameState, uid: number | undefined): TargetRef[] => {
  const unit = findUnit(state, uid)?.unit;
  return unit && alive(unit) ? [unitRef(unit)] : [];
};

/**
 * The units beside the picked one. If it is still on the board they sit on either side of it;
 * if it is gone, the units that closed the gap sit at its old index and just before it.
 */
function neighbours(state: GameState, { picked, pickedPos }: Pick): TargetRef[] {
  if (!pickedPos) {
    return [];
  }
  const board = state.players[pickedPos.player].board;
  const pickedUid = picked?.kind === 'unit' ? picked.uid : undefined;
  const currentIndex = pickedUid === undefined ? -1 : board.findIndex((unit) => unit.uid === pickedUid);
  const stillThere = currentIndex >= 0;
  const index = stillThere ? currentIndex : pickedPos.index;
  const sides = [board[index - 1], board[stillThere ? index + 1 : index]];
  return sides.filter((unit): unit is Unit => !!unit && alive(unit) && unit.uid !== pickedUid).map(unitRef);
}

function pickedTargets(state: GameState, picked: TargetRef | undefined): TargetRef[] {
  if (!picked) {
    return [];
  }
  if (picked.kind === 'hero') {
    return [picked];
  }
  const unit = findUnit(state, picked.uid)?.unit;
  return unit && alive(unit) ? [picked] : [];
}

export function resolveTargets(ctx: Ctx, effect: Effect, source: Source, pick: Pick): TargetRef[] {
  const { state } = ctx;
  const spec = effect.target;
  if (!spec) {
    return [];
  }
  if (isPickTarget(spec)) {
    return pickedTargets(state, pick.picked);
  }
  const mine = state.players[source.player];
  const theirs = state.players[other(source.player)];
  const count = effect.count ?? 1;
  switch (spec) {
    case 'self':
      return livingUnitRef(state, source.unitUid);
    case 'enemy-hero':
      return [heroRef(theirs.id)];
    case 'friendly-hero':
      return [heroRef(mine.id)];
    case 'all-enemy-units':
      return livingRefs(theirs);
    case 'all-friendly-units':
      return livingRefs(mine);
    case 'all-other-friendly-units':
      return livingRefs(mine, source.unitUid);
    case 'all-units':
      return [...livingRefs(mine), ...livingRefs(theirs)];
    case 'all-enemy-characters':
      return [...livingRefs(theirs), heroRef(theirs.id)];
    case 'all-friendly-characters':
      return [heroRef(mine.id), ...livingRefs(mine)];
    case 'random-enemy-unit':
      return chooseRandom(state, livingRefs(theirs), count);
    case 'random-enemy-character':
      return chooseRandom(state, [heroRef(theirs.id), ...livingRefs(theirs)], count);
    case 'random-other-enemy-unit': {
      const pickedUid = pick.picked?.kind === 'unit' ? pick.picked.uid : undefined;
      return chooseRandom(state, livingRefs(theirs, pickedUid), count);
    }
    case 'neighbours':
      return neighbours(state, pick);
    case 'trigger-unit':
      return livingUnitRef(state, source.triggerUnit);
  }
}
