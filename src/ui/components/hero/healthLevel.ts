export type HealthLevel = 'ok' | 'low' | 'critical';

/** Health below these turns the halo honey, then red. */
const LOW_HEALTH = 20;
const CRITICAL_HEALTH = 10;

/** Halo color band for a hero's Health: green from 20, honey under 20, red (beating) under 10. */
export function healthLevel(health: number): HealthLevel {
  if (health < CRITICAL_HEALTH) {
    return 'critical';
  }
  if (health < LOW_HEALTH) {
    return 'low';
  }
  return 'ok';
}

/** Most pastilles the halo draws; past this each pastille stands for several Health. */
export const MAX_BEADS = 40;

/** How many pastilles the halo has and how many are lit: one per Health, grouped if max is huge. */
export function haloBeads(health: number, max: number): { count: number; lit: number } {
  if (max <= 0) {
    return { count: 0, lit: 0 };
  }
  const healthPerBead = Math.ceil(max / MAX_BEADS);
  const count = Math.ceil(max / healthPerBead);
  const lit = Math.min(count, Math.max(0, Math.ceil(health / healthPerBead)));
  return { count, lit };
}
