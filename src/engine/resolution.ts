import { type GlyphWhen, SPIDERLING, type Trigger } from '../content/schema';
import { type Ctx, cardDef, MAX_TRIGGER_DEPTH, type Source } from './context';
import { runEffects, unitSource } from './effects';
import { summon } from './primitives';
import { alive, findUnit, has, isOver } from './queries/refs';
import { blessing, buryPerennial } from './seasons';
import { type GameState, other, type PlayerId, type Unit } from './types';

function winnerOf(state: GameState): GameState['winner'] {
  const firstDead = state.players[0].health <= 0;
  const secondDead = state.players[1].health <= 0;
  if (firstDead && secondDead) {
    return 'draw';
  }
  if (firstDead) {
    return 1;
  }
  return secondDead ? 0 : null;
}

export function checkHeroes(ctx: Ctx): void {
  const { state } = ctx;
  if (isOver(state)) {
    return;
  }
  const winner = winnerOf(state);
  if (winner === null) {
    return;
  }
  state.phase = 'over';
  state.winner = winner;
  ctx.events.push({ type: 'gameOver', winner });
}

interface Fallen {
  unit: Unit;
  index: number;
}

/** Takes every dead unit off the board at once, active player first, left to right. */
function removeDead(ctx: Ctx): Fallen[] {
  const { state } = ctx;
  const order: PlayerId[] = [state.active, other(state.active)];
  const fallen: Fallen[] = order.flatMap((pid) =>
    state.players[pid].board.flatMap((unit, index) => (alive(unit) ? [] : [{ unit, index }])),
  );
  for (const pid of order) {
    state.players[pid].board = state.players[pid].board.filter(alive);
  }
  for (const { unit } of fallen) {
    state.players[unit.owner].graveyard.push(unit.cardId);
    ctx.events.push({ type: 'death', player: unit.owner, unit: unit.uid, cardId: unit.cardId });
  }
  return fallen;
}

/** Cocoon, Perennial, Farewell (twice in Autumn) and "when a friendly unit faints" glyphs. */
function sayFarewell(ctx: Ctx, { unit, index }: Fallen): void {
  if (has(unit, 'cocoon')) {
    summon(ctx, unit.owner, SPIDERLING, unitSource(unit, index));
  }
  buryPerennial(ctx, unit);
  const farewells = unit.effects.filter((effect) => effect.on === 'farewell');
  const times = 1 + (blessing(ctx, unit.owner)?.farewellRepeats ?? 0);
  for (let repeat = 0; repeat < times && farewells.length && !isOver(ctx.state); repeat++) {
    runEffects(ctx, farewells, unitSource(unit, index));
  }
  fireGlyphs(ctx, unit.owner, 'friendly-unit-faints', { triggerCard: unit.cardId });
}

/** Remove dead units (simultaneously), then resolve Farewell triggers: active player first, left to right. */
export function cleanup(ctx: Ctx): void {
  for (let pass = 0; pass < MAX_TRIGGER_DEPTH && !isOver(ctx.state); pass++) {
    const fallen = removeDead(ctx);
    if (!fallen.length) {
      break;
    }
    checkHeroes(ctx);
    for (const each of fallen) {
      if (isOver(ctx.state)) {
        break;
      }
      sayFarewell(ctx, each);
    }
  }
  checkHeroes(ctx);
}

type GlyphInfo = Pick<Source, 'triggerUnit' | 'triggerCard' | 'counter'>;

/** Glyphs that need their triggering unit alive (and, for attacks, not frozen) to fire. */
function triggerUnitGone(ctx: Ctx, when: GlyphWhen, info: GlyphInfo): boolean {
  if (when !== 'enemy-attacks' && when !== 'enemy-unit-played') {
    return false;
  }
  const unit = findUnit(ctx.state, info.triggerUnit)?.unit;
  return !unit || !alive(unit) || (when === 'enemy-attacks' && unit.frozen);
}

export function fireGlyphs(ctx: Ctx, owner: PlayerId, when: GlyphWhen, info: GlyphInfo): void {
  const { state } = ctx;
  if (state.phase !== 'main' || owner === state.active) {
    return;
  }
  const player = state.players[owner];
  for (const glyph of player.glyphs.slice()) {
    if (state.phase !== 'main') {
      return;
    }
    const def = cardDef(ctx, glyph.cardId);
    if (!def || def.glyph?.when !== when) {
      continue;
    }
    if (triggerUnitGone(ctx, when, info)) {
      return;
    }
    player.glyphs = player.glyphs.filter((each) => each.uid !== glyph.uid);
    player.graveyard.push(glyph.cardId);
    player.stats.glyphsFired++;
    ctx.events.push({ type: 'glyph', player: owner, cardId: glyph.cardId });
    runEffects(ctx, def.effects, { kind: 'glyph', player: owner, cardId: glyph.cardId, ...info });
    if (info.counter?.countered) {
      return;
    }
  }
}

/** Unit triggers the turn structure fires (Arrive and Farewell resolve elsewhere). */
export type TurnTrigger = Extract<Trigger, 'dawn' | 'dusk' | 'spellsong' | 'season'>;

export function runTriggers(ctx: Ctx, pid: PlayerId, trigger: TurnTrigger): void {
  const player = ctx.state.players[pid];
  for (const unit of player.board.slice()) {
    if (ctx.state.phase !== 'main') {
      return;
    }
    if (!alive(unit) || !player.board.includes(unit)) {
      continue;
    }
    const triggered = unit.effects.filter((effect) => effect.on === trigger);
    if (triggered.length) {
      runEffects(ctx, triggered, unitSource(unit));
    }
  }
}
