export type HealthLevel = 'ok' | 'low' | 'critical';

/** Halo color band for a hero's Health: green from 20, honey under 20, red (beating) under 10. */
export function healthLevel(health: number): HealthLevel {
  if (health < 10) return 'critical';
  if (health < 20) return 'low';
  return 'ok';
}

/** Most pastilles the halo draws; past this each pastille stands for several Health. */
export const MAX_BEADS = 40;

/** How many pastilles the halo has and how many are lit: one per Health, grouped if max is huge. */
export function haloBeads(health: number, max: number): { count: number; lit: number } {
  if (max <= 0) return { count: 0, lit: 0 };
  const per = Math.ceil(max / MAX_BEADS);
  const count = Math.ceil(max / per);
  const lit = Math.min(count, Math.max(0, Math.ceil(health / per)));
  return { count, lit };
}
