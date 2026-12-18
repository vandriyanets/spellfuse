import type { Range } from '../schedule';

/** The look of each ambient mover: random ranges and fixed settings, in the units named. */

/** Flyers start and end just off the table (container-query units: 100 = the table's width). */
export const OFF_LEFT_CQW = -10;
export const OFF_RIGHT_CQW = 110;

export const FLYER = {
  waves: { min: 2, max: 5 },
  amplitudeCqh: { min: 2, max: 9 },
  driftCqh: { min: -18, max: 18 },
  /** Bats and dragonflies are quick; butterflies and moths dawdle. */
  fastSeconds: { min: 3, max: 6 },
  slowSeconds: { min: 6, max: 11 },
  scale: { min: 0.75, max: 1.2 },
  fastBeatSeconds: { min: 0.12, max: 0.2 },
  slowBeatSeconds: { min: 0.22, max: 0.34 },
} satisfies Record<string, Range>;

export const SCURRY = {
  stopCqw: { min: 25, max: 75 },
  offLeftCqw: -8,
  offRightCqw: 108,
  seconds: { min: 5, max: 8 },
  /** Run in, sniff from 35% to 65% of the time, run on. */
  stopsAt: 0.35,
  goesOnAt: 0.65,
  scale: 0.9,
  beatSeconds: 0.14,
} as const;

export const STREAK = {
  angleDeg: { min: 15, max: 40 },
  lengthCqw: { min: 18, max: 32 },
  seconds: { min: 0.7, max: 1.3 },
  /** A streak falling to the left is drawn turned around. */
  turnAroundDeg: 180,
} as const;
