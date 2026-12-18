import { MS_PER_SECOND } from '../../units';

/**
 * When ambient creatures show up. Pauses are random, not a timer: drawn from an exponential
 * distribution (like real chance events: usually soonish, now and then a long quiet spell),
 * kept inside [min, max]. Sometimes a second one follows right behind (a pair of bats).
 */
export type Rng = () => number;

/** An inclusive numeric range. */
export interface Range {
  min: number;
  max: number;
}

/** The exponential draw's mean sits at a third of the range. */
const MEAN_SHARE_OF_RANGE = 3;
/** Keeps the draw away from log(0). */
const MAX_DRAW = 0.999;
/** Followers of a burst: at most this many, each arriving a random beat after the last. */
const MAX_FOLLOWERS = 3;
const FOLLOWER_DELAY_MS: Range = { min: 250, max: 1150 };

/** A pause in milliseconds between `min` and `max` seconds, weighted towards the short end. */
export function nextPause(rng: Rng, [min, max]: readonly [number, number]): number {
  const span = max - min;
  // The tail past `max` wraps back in, so the whole range is used.
  const draw = -Math.log(1 - rng() * MAX_DRAW) * (span / MEAN_SHARE_OF_RANGE);
  return Math.round((min + (span ? draw % span : 0)) * MS_PER_SECOND);
}

/** Extra appearances right after this one: each further follower is less likely. */
export function burstDelays(rng: Rng, chance = 0): number[] {
  const delays: number[] = [];
  let followChance = chance;
  while (delays.length < MAX_FOLLOWERS && rng() < followChance) {
    const beat = Math.round(FOLLOWER_DELAY_MS.min + rng() * (FOLLOWER_DELAY_MS.max - FOLLOWER_DELAY_MS.min));
    delays.push(beat * (delays.length + 1));
    followChance /= 2;
  }
  return delays;
}

/** A random number in [low, high]. */
export const between = (rng: Rng, low: number, high: number): number => low + rng() * (high - low);

/** A random number inside `range`. */
export const inRange = (rng: Rng, range: Range): number => between(rng, range.min, range.max);

/** Pick a point inside `area` (fractions of the table), or anywhere. */
export function pointIn(
  rng: Rng,
  area?: { x: [number, number]; y: [number, number] },
): { x: number; y: number } {
  const [left, right] = area?.x ?? [0, 1];
  const [top, bottom] = area?.y ?? [0, 1];
  return { x: between(rng, left, right), y: between(rng, top, bottom) };
}
