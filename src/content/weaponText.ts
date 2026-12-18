import { tRules } from '../i18n/core';
import type { CardDef, Effect } from './schema';
import { signed } from './textParts';

/** "+1 Attack", "+1 Durability" or "+1/+1" for a weapon buff. */
export function weaponStatsText(attack: number, durability: number): string {
  if (!durability) {
    return tRules('stats.attack', { sign: attack > 0 ? '+' : '', value: attack });
  }
  if (!attack) {
    return tRules('stats.durability', { value: durability });
  }
  return tRules('stats.both', { attack: signed(attack), health: signed(durability) });
}

/** Rules text of the weapon effects: equip a weapon, or buff the weapon you hold. */
export function weaponEffectText(effect: Effect, token?: CardDef): string {
  if (effect.do === 'equip') {
    const stats = `${token?.attack ?? 0}/${token?.durability ?? 0}`;
    return tRules('do.equip', { stats, name: token?.name ?? effect.token });
  }
  return tRules('do.buffWeapon', { stats: weaponStatsText(effect.attack ?? 0, effect.durability ?? 0) });
}
