import type { ContentDB } from '../content/db';
import type { CardDef } from '../content/schema';
import type { Ctx } from './context';
import type { PlayerId, PlayerState } from './types';

/** Only a mage marked `wieldsWeapons` can equip weapons. */
export const canWield = (db: ContentDB, player: PlayerState): boolean =>
  !!db.heroes.get(player.heroId)?.wieldsWeapons;

export interface EquipOptions {
  /** Equipped by playing the card from hand (rather than by an effect). */
  fromHand?: boolean;
}

/** Equip a weapon (breaking the one held). Does nothing for a mage who can't wield weapons. */
export function equipWeapon(ctx: Ctx, pid: PlayerId, def: CardDef, options: EquipOptions = {}): void {
  const player = ctx.state.players[pid];
  if (def.type !== 'weapon' || !canWield(ctx.db, player)) {
    return;
  }
  if (player.weapon) {
    breakWeapon(ctx, pid);
  }
  player.weapon = {
    cardId: def.id,
    attack: def.attack ?? 0,
    durability: def.durability ?? 1,
    keywords: [...(def.keywords ?? [])],
  };
  const fromHand = options.fromHand ? { fromHand: true } : {};
  ctx.events.push({ type: 'equip', player: pid, cardId: def.id, ...fromHand });
}

export function breakWeapon(ctx: Ctx, pid: PlayerId): void {
  const player = ctx.state.players[pid];
  if (!player.weapon) {
    return;
  }
  const cardId = player.weapon.cardId;
  player.weapon = null;
  player.graveyard.push(cardId);
  ctx.events.push({ type: 'weaponBreak', player: pid, cardId });
}

export interface WeaponBuff {
  attack: number;
  durability: number;
}

export function buffWeapon(ctx: Ctx, pid: PlayerId, buff: WeaponBuff): void {
  const weapon = ctx.state.players[pid].weapon;
  if (!weapon) {
    return;
  }
  weapon.attack += buff.attack;
  weapon.durability += buff.durability;
  ctx.events.push({ type: 'weaponBuff', player: pid, ...buff });
  if (weapon.durability <= 0) {
    breakWeapon(ctx, pid);
  }
}
