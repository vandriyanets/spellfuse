import type { ContentDB } from '../content/db';
import type { CardDef } from '../content/schema';
import type { Ctx } from './context';
import type { PlayerId, PlayerState } from './types';

/** Only a mage marked `wieldsWeapons` can equip weapons. */
export const canWield = (db: ContentDB, p: PlayerState) => !!db.heroes.get(p.heroId)?.wieldsWeapons;

/** Equip a weapon (breaking the one held). Does nothing for a mage who can't wield weapons. */
export function equipWeapon(ctx: Ctx, pid: PlayerId, def: CardDef, fromHand = false) {
  const p = ctx.s.players[pid];
  if (def.type !== 'weapon' || !canWield(ctx.db, p)) return;
  if (p.weapon) breakWeapon(ctx, pid);
  p.weapon = {
    cardId: def.id,
    attack: def.attack ?? 0,
    durability: def.durability ?? 1,
    keywords: [...(def.keywords ?? [])],
  };
  ctx.ev.push({ t: 'equip', player: pid, cardId: def.id, ...(fromHand ? { fromHand } : {}) });
}

export function breakWeapon(ctx: Ctx, pid: PlayerId) {
  const p = ctx.s.players[pid];
  if (!p.weapon) return;
  const id = p.weapon.cardId;
  p.weapon = null;
  p.graveyard.push(id);
  ctx.ev.push({ t: 'weaponBreak', player: pid, cardId: id });
}

export function buffWeapon(ctx: Ctx, pid: PlayerId, attack: number, durability: number) {
  const w = ctx.s.players[pid].weapon;
  if (!w) return;
  w.attack += attack;
  w.durability += durability;
  ctx.ev.push({ t: 'weaponBuff', player: pid, attack, durability });
  if (w.durability <= 0) breakWeapon(ctx, pid);
}
