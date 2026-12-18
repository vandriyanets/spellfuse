/** Unit conversions the UI keeps doing; named once so the numbers carry their meaning. */
export const PERCENT = 100;
export const MS_PER_SECOND = 1000;
const DEGREES_PER_HALF_TURN = 180;

/** A 0..1 fraction as a CSS percentage, e.g. 0.25 → "25%". */
export const percent = (fraction: number): string => `${fraction * PERCENT}%`;

export const toRadians = (degrees: number): number => (degrees * Math.PI) / DEGREES_PER_HALF_TURN;

export const toDegrees = (radians: number): number => (radians * DEGREES_PER_HALF_TURN) / Math.PI;

/** A slider's 0..100 value as a 0..1 level. */
export const fromPercent = (value: number): number => value / PERCENT;
