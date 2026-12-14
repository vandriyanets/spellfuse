/**
 * When ambient creatures show up. Pauses are random, not a timer: drawn from an exponential
 * distribution (like real chance events: usually soonish, now and then a long quiet spell),
 * kept inside [min, max]. Sometimes a second one follows right behind (a pair of bats).
 */
export type Rng = () => number;

/** A pause in milliseconds between `min` and `max` seconds, weighted towards the short end. */
export function nextPause(rng: Rng, [min, max]: readonly [number, number]): number {
  const span = max - min;
  // Mean at a third of the range; the tail past `max` wraps back in, so the whole range is used.
  const draw = -Math.log(1 - rng() * 0.999) * (span / 3);
  return Math.round((min + (span ? draw % span : 0)) * 1000);
}

/** Extra appearances right after this one: each further follower is less likely. */
export function burstDelays(rng: Rng, chance = 0): number[] {
  const out: number[] = [];
  let p = chance;
  while (out.length < 3 && rng() < p) {
    out.push(Math.round(250 + rng() * 900) * (out.length + 1));
    p /= 2;
  }
  return out;
}

/** A random number in [a, b]. */
export const between = (rng: Rng, a: number, b: number) => a + rng() * (b - a);

/** Pick a point inside `area` (fractions of the table), or anywhere. */
export function pointIn(rng: Rng, area?: { x: [number, number]; y: [number, number] }) {
  const x = area?.x ?? [0, 1];
  const y = area?.y ?? [0, 1];
  return { x: between(rng, x[0], x[1]), y: between(rng, y[0], y[1]) };
}
