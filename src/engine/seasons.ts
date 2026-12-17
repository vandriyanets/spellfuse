import { SEASONS, type Season } from '../content/schema';
import type { Ctx } from './context';
import { runEffects } from './effects';
import { addCardToHand } from './primitives';
import { has } from './queries/refs';
import { runTriggers } from './resolution';
import type { GameState, PlayerId, Unit } from './types';

/**
 * The Wheel of the Year. Only a mage marked `keepsSeasons` has one (`PlayerState.season`); every
 * season helper is a no-op for everyone else. The seasons only ever help the wheel's keeper.
 */

export const seasonOf = (s: GameState, pid: PlayerId): Season | undefined => s.players[pid].season?.current;

/** The keeper's current season rules from seasons.json, or undefined without a wheel. */
export function blessing(ctx: Ctx, pid: PlayerId) {
  const now = seasonOf(ctx.s, pid);
  return now ? ctx.db.seasons.seasons[now] : undefined;
}

/** Turn the wheel to `next`: announce it, bring Perennials back in Spring, fire "when the season turns". */
function enterSeason(ctx: Ctx, pid: PlayerId, next: Season) {
  const w = ctx.s.players[pid].season;
  if (!w) return;
  w.current = next;
  w.turnsLeft = ctx.db.seasons.length;
  ctx.ev.push({ t: 'season', player: pid, season: next });
  if (next === 'spring') {
    const back = w.buried;
    w.buried = [];
    for (const id of back) addCardToHand(ctx, pid, id);
  }
  runTriggers(ctx, pid, 'season');
}

export function advanceSeason(ctx: Ctx, pid: PlayerId, steps = 1) {
  for (let i = 0; i < steps; i++) {
    const w = ctx.s.players[pid].season;
    if (!w || ctx.s.phase === 'over') return;
    enterSeason(ctx, pid, SEASONS[(SEASONS.indexOf(w.current) + 1) % SEASONS.length]!);
  }
}

/** Jump straight to a season. Setting the season it already is does nothing. */
export function setSeason(ctx: Ctx, pid: PlayerId, season: Season) {
  const w = ctx.s.players[pid].season;
  if (w && w.current !== season) enterSeason(ctx, pid, season);
}

/** The season stays for `n` more of the keeper's Dawns. */
export function holdSeason(ctx: Ctx, pid: PlayerId, n = 1) {
  const w = ctx.s.players[pid].season;
  if (w) w.turnsLeft += n;
}

/** At the keeper's Dawn: count down, and turn the wheel when the season has run its course. */
export function tickWheel(ctx: Ctx, pid: PlayerId) {
  const w = ctx.s.players[pid].season;
  if (!w) return;
  w.turnsLeft--;
  if (w.turnsLeft <= 0) advanceSeason(ctx, pid);
}

/** The current season's Gift (Hazel's hero power after it turns the page). */
export function runGift(ctx: Ctx, pid: PlayerId) {
  const b = blessing(ctx, pid);
  if (b) runEffects(ctx, b.gift.effects, { kind: 'power', player: pid });
}

/** A fainted Perennial waits under the soil for its owner's next Spring. */
export function buryPerennial(ctx: Ctx, u: Unit) {
  const w = ctx.s.players[u.owner].season;
  if (w && has(u, 'perennial')) w.buried.push(u.cardId);
}
