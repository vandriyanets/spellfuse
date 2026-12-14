import { tr } from '../i18n/core';
import type { CardDef, Effect } from './schema';

const signed = (n: number) => (n >= 0 ? `+${n}` : String(n));

/** "+1 Attack", "+1 Durability" or "+1/+1" for a weapon buff. */
export function weaponStatsText(attack: number, durability: number) {
  if (!durability) return tr('stats.attack', { sign: attack > 0 ? '+' : '', n: attack });
  if (!attack) return tr('stats.durability', { n: durability });
  return tr('stats.both', { a: signed(attack), h: signed(durability) });
}

/** Rules text of the weapon effects: equip a weapon, or buff the weapon you hold. */
export function weaponEffectText(e: Effect, token?: CardDef) {
  if (e.do === 'equip') {
    const stats = `${token?.attack ?? 0}/${token?.durability ?? 0}`;
    return tr('do.equip', { stats, name: token?.name ?? e.token });
  }
  return tr('do.buffWeapon', { stats: weaponStatsText(e.attack ?? 0, e.durability ?? 0) });
}
