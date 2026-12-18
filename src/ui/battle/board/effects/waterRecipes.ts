/** The look of the water effects: drips, ripples and leaping fish (units in the names). */

export const RING = {
  startScale: 0.1,
  startOpacity: 0.9,
  quickSeconds: 0.9,
  slowSeconds: 2.6,
} as const;

/** A drop: the bead falls from above, shrinks into the water, then a ring and two droplets. */
export const DRIP = {
  beadScale: { falling: 1.6, landed: 1, sinking: 0.3 },
  fallFromPx: -18,
  beadSeconds: 0.45,
  /** The bead lands 60% of the way through its animation. */
  landsAt: 0.6,
  ringDelay: 0.25,
  ringSize: 0.7,
  dropletReachPx: 9,
  dropletRisePx: -8,
  dropletSettlePx: 2,
  dropletSeconds: 0.5,
  dropletDelay: 0.27,
} as const;

export const RIPPLE = {
  /** Two or three rings, equally likely. */
  fewRings: 2,
  manyRings: 3,
  size: { min: 1.2, max: 2.2 },
  ringDelay: 0.45,
  /** Each later ring is 20% smaller. */
  shrinkPerRing: 0.2,
} as const;

export const LEAPER = {
  reachCqw: { min: 6, max: 11 },
  heightCqh: { min: 5, max: 9 },
  seconds: { min: 0.8, max: 1.1 },
  /** Nose up on the way out, nose down on the way in. */
  leaveTiltDeg: -40,
  diveTiltDeg: 45,
  splashSize: 0.8,
} as const;
