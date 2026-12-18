import type { Effect } from '../../content/schema';
import { type Ctx, MAX_TRIGGER_DEPTH, type Source } from '../context';
import { attunementOf, enemyHasFrozen, findUnit, isOver } from '../queries/refs';
import { blessing, seasonOf } from '../seasons';
import { resolveTargets } from '../targeting';
import type { PlayerId, TargetRef, Unit } from '../types';
import { PLAYER_EFFECTS } from './playerEffects';
import type { EffectHandlers } from './types';
import { UNIT_EFFECTS } from './unitEffects';

const HANDLERS: EffectHandlers = { ...PLAYER_EFFECTS, ...UNIT_EFFECTS };

export function applyEffect(ctx: Ctx, effect: Effect, source: Source, targets: TargetRef[]): void {
  const { state } = ctx;
  const isSpell = source.kind === 'spell' || source.kind === 'glyph';
  const units = () =>
    targets
      .map((target) => (target.kind === 'unit' ? findUnit(state, target.uid)?.unit : undefined))
      .filter((unit): unit is Unit => !!unit);
  HANDLERS[effect.do](ctx, {
    effect,
    source,
    targets,
    units,
    spellBonus: isSpell ? attunementOf(state, source.player) : 0,
    seasonDamage: isSpell ? (blessing(ctx, source.player)?.spellDamage ?? 0) : 0,
  });
}

/** Does the effect's `if` condition hold for its caster right now? */
function conditionHolds(ctx: Ctx, effect: Effect, pid: PlayerId): boolean {
  const condition = effect.if;
  if (!condition) {
    return true;
  }
  const player = ctx.state.players[pid];
  if (condition.spellsThisTurn && player.spellsThisTurn < condition.spellsThisTurn) {
    return false;
  }
  if (condition.hasWeapon && !player.weapon) {
    return false;
  }
  if (condition.enemyFrozen && !enemyHasFrozen(ctx.state, pid)) {
    return false;
  }
  return !(condition.season && seasonOf(ctx.state, pid) !== condition.season);
}

export function runEffects(ctx: Ctx, effects: Effect[], source: Source, picked?: TargetRef): void {
  if (isOver(ctx.state) || !effects.length || ctx.depth >= MAX_TRIGGER_DEPTH) {
    return;
  }
  ctx.depth++;
  const pickedUnit = picked?.kind === 'unit' ? findUnit(ctx.state, picked.uid) : null;
  const pickedPos = pickedUnit ? { player: pickedUnit.player, index: pickedUnit.index } : undefined;
  for (const effect of effects) {
    if (isOver(ctx.state)) {
      break;
    }
    if (conditionHolds(ctx, effect, source.player)) {
      applyEffect(ctx, effect, source, resolveTargets(ctx, effect, source, { picked, pickedPos }));
    }
  }
  ctx.depth--;
}

export const unitSource = (unit: Unit, index?: number): Source => ({
  kind: 'unit',
  player: unit.owner,
  cardId: unit.cardId,
  unitUid: unit.uid,
  unitIndex: index,
});
