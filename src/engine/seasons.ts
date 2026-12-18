import { SEASONS, type Season, type SeasonsDef } from '../content/schema';
import type { Ctx } from './context';
import { runEffects } from './effects';
import { addCardToHand } from './primitives';
import { has, isOver } from './queries/refs';
import { runTriggers } from './resolution';
import type { GameState, PlayerId, Unit } from './types';

type SeasonDef = SeasonsDef['seasons'][Season];

/**
 * The Wheel of the Year. Only a mage marked `keepsSeasons` has one (`PlayerState.season`); every
 * season helper is a no-op for everyone else. The seasons only ever help the wheel's keeper.
 */

export const seasonOf = (state: GameState, pid: PlayerId): Season | undefined =>
  state.players[pid].season?.current;

/** The keeper's current season rules from seasons.json, or undefined without a wheel. */
export function blessing(ctx: Ctx, pid: PlayerId): SeasonDef | undefined {
  const current = seasonOf(ctx.state, pid);
  return current ? ctx.db.seasons.seasons[current] : undefined;
}

/** The season after `season` on the wheel. */
export const nextSeason = (season: Season): Season =>
  SEASONS[(SEASONS.indexOf(season) + 1) % SEASONS.length] ?? season;

/** Turn the wheel to `next`: announce it, bring Perennials back in Spring, fire "when the season turns". */
function enterSeason(ctx: Ctx, pid: PlayerId, next: Season): void {
  const wheel = ctx.state.players[pid].season;
  if (!wheel) {
    return;
  }
  wheel.current = next;
  wheel.turnsLeft = ctx.db.seasons.length;
  ctx.events.push({ type: 'season', player: pid, season: next });
  if (next === 'spring') {
    const returning = wheel.buried;
    wheel.buried = [];
    for (const cardId of returning) {
      addCardToHand(ctx, pid, cardId);
    }
  }
  runTriggers(ctx, pid, 'season');
}

export function advanceSeason(ctx: Ctx, pid: PlayerId, steps = 1): void {
  for (let step = 0; step < steps; step++) {
    const wheel = ctx.state.players[pid].season;
    if (!wheel || isOver(ctx.state)) {
      return;
    }
    enterSeason(ctx, pid, nextSeason(wheel.current));
  }
}

/** Jump straight to a season. Setting the season it already is does nothing. */
export function setSeason(ctx: Ctx, pid: PlayerId, season: Season): void {
  const wheel = ctx.state.players[pid].season;
  if (wheel && wheel.current !== season) {
    enterSeason(ctx, pid, season);
  }
}

/** The season stays for `turns` more of the keeper's Dawns. */
export function holdSeason(ctx: Ctx, pid: PlayerId, turns = 1): void {
  const wheel = ctx.state.players[pid].season;
  if (wheel) {
    wheel.turnsLeft += turns;
  }
}

/** At the keeper's Dawn: count down, and turn the wheel when the season has run its course. */
export function tickWheel(ctx: Ctx, pid: PlayerId): void {
  const wheel = ctx.state.players[pid].season;
  if (!wheel) {
    return;
  }
  wheel.turnsLeft--;
  if (wheel.turnsLeft <= 0) {
    advanceSeason(ctx, pid);
  }
}

/** The current season's Gift (Hazel's hero power after it turns the page). */
export function runGift(ctx: Ctx, pid: PlayerId): void {
  const current = blessing(ctx, pid);
  if (current) {
    runEffects(ctx, current.gift.effects, { kind: 'power', player: pid });
  }
}

/** A fainted Perennial waits under the soil for its owner's next Spring. */
export function buryPerennial(ctx: Ctx, unit: Unit): void {
  const wheel = ctx.state.players[unit.owner].season;
  if (wheel && has(unit, 'perennial')) {
    wheel.buried.push(unit.cardId);
  }
}
