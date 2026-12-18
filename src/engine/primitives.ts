import type { CardDef } from '../content/schema';
import { type Ctx, cardDef, type Source } from './context';
import { findUnit, has, heroRef } from './queries/refs';
import type { PlayerId, TargetRef, Unit } from './types';

export function makeUnit(ctx: Ctx, def: CardDef, owner: PlayerId): Unit {
  return {
    uid: ctx.state.nextUid++,
    cardId: def.id,
    owner,
    attack: def.attack ?? 0,
    health: def.health ?? 1,
    maxHealth: def.health ?? 1,
    keywords: [...(def.keywords ?? [])],
    attunement: def.attunement ?? 0,
    effects: def.effects,
    infusions: [],
    ascended: false,
    hushed: false,
    frozen: false,
    frozenTurn: 0,
    attacksLeft: 1,
    summonedTurn: ctx.state.turn,
    mods: [],
  };
}

/** Damage a hero (armor absorbs it first) or a unit (a Barrier absorbs one hit). Returns the damage dealt. */
function applyDamage(ctx: Ctx, target: TargetRef, amount: number): number {
  if (target.kind === 'hero') {
    const player = ctx.state.players[target.player];
    const absorbed = Math.min(player.armor, amount);
    player.armor -= absorbed;
    player.health -= amount - absorbed;
    return amount;
  }
  const unit = findUnit(ctx.state, target.uid)?.unit;
  if (!unit) {
    return 0;
  }
  if (has(unit, 'barrier')) {
    unit.keywords = unit.keywords.filter((keyword) => keyword !== 'barrier');
    ctx.events.push({ type: 'barrier', unit: unit.uid });
    return 0;
  }
  unit.health -= amount;
  return amount;
}

export function dealDamage(ctx: Ctx, target: TargetRef, amount: number, sourceUnit?: Unit): number {
  if (amount <= 0 || applyDamage(ctx, target, amount) === 0) {
    return 0;
  }
  ctx.events.push({ type: 'damage', target, amount });
  if (sourceUnit && has(sourceUnit, 'lifebond')) {
    heal(ctx, heroRef(sourceUnit.owner), amount);
  }
  if (target.kind === 'unit' && sourceUnit && has(sourceUnit, 'web')) {
    const hit = findUnit(ctx.state, target.uid)?.unit;
    if (hit && !hit.frozen) {
      freezeUnit(ctx, hit);
    }
  }
  return amount;
}

export function freezeUnit(ctx: Ctx, unit: Unit): void {
  unit.frozen = true;
  unit.frozenTurn = ctx.state.turn;
  ctx.events.push({ type: 'freeze', unit: unit.uid });
}

export function heal(ctx: Ctx, target: TargetRef, amount: number): void {
  if (amount <= 0) {
    return;
  }
  const healed =
    target.kind === 'hero' ? ctx.state.players[target.player] : findUnit(ctx.state, target.uid)?.unit;
  if (!healed || healed.health <= 0) {
    return;
  }
  const before = healed.health;
  healed.health = Math.min(healed.maxHealth, healed.health + amount);
  if (healed.health > before) {
    ctx.events.push({ type: 'heal', target, amount: healed.health - before });
  }
}

export function drawCards(ctx: Ctx, pid: PlayerId, count: number): void {
  const player = ctx.state.players[pid];
  for (let drawn = 0; drawn < count; drawn++) {
    const card = player.deck.shift();
    if (!card) {
      player.fatigue++;
      ctx.events.push({ type: 'fatigue', player: pid, amount: player.fatigue });
      dealDamage(ctx, heroRef(pid), player.fatigue);
    } else if (player.hand.length >= ctx.db.rules.handLimit) {
      player.graveyard.push(card.cardId);
      ctx.events.push({ type: 'burn', player: pid, cardId: card.cardId });
    } else {
      player.hand.push(card);
      ctx.events.push({ type: 'draw', player: pid, cardId: card.cardId });
    }
  }
}

export interface AddToHandOptions {
  /** An Echo copy: costs more and vanishes at the end of the turn. */
  echo?: boolean;
}

export function addCardToHand(ctx: Ctx, pid: PlayerId, cardId: string, options: AddToHandOptions = {}): void {
  const player = ctx.state.players[pid];
  if (player.hand.length >= ctx.db.rules.handLimit) {
    ctx.events.push({ type: 'burn', player: pid, cardId });
    return;
  }
  const echo = !!options.echo;
  player.hand.push({ uid: ctx.state.nextUid++, cardId, ...(echo ? { echo: true } : {}) });
  ctx.events.push(echo ? { type: 'echo', player: pid, cardId } : { type: 'draw', player: pid, cardId });
}

export function summon(ctx: Ctx, pid: PlayerId, tokenId: string, source: Source): void {
  const player = ctx.state.players[pid];
  const def = cardDef(ctx, tokenId);
  if (player.board.length >= ctx.db.rules.boardSize || !def) {
    return;
  }
  const unit = makeUnit(ctx, def, pid);
  const beside = findUnit(ctx.state, source.unitUid);
  let index = player.board.length;
  if (beside && beside.player === pid) {
    index = beside.index + 1;
  } else if (source.unitIndex !== undefined) {
    index = Math.min(source.unitIndex, player.board.length);
  }
  player.board.splice(index, 0, unit);
  ctx.events.push({ type: 'summon', player: pid, unit: unit.uid, cardId: unit.cardId });
}
