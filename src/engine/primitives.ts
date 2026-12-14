import type { CardDef } from '../content/schema';
import { type Ctx, cardDef, type Source } from './context';
import { findUnit, has, heroRef } from './queries/refs';
import type { PlayerId, TargetRef, Unit } from './types';

export function makeUnit(ctx: Ctx, def: CardDef, owner: PlayerId): Unit {
  return {
    uid: ctx.s.nextUid++,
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
    summonedTurn: ctx.s.turn,
    mods: [],
  };
}

export function dealDamage(ctx: Ctx, t: TargetRef, amount: number, sourceUnit?: Unit): number {
  if (amount <= 0) return 0;
  if (t.kind === 'hero') {
    const p = ctx.s.players[t.player];
    const absorbed = Math.min(p.armor, amount);
    p.armor -= absorbed;
    p.health -= amount - absorbed;
  } else {
    const f = findUnit(ctx.s, t.uid);
    if (!f) return 0;
    if (has(f.unit, 'barrier')) {
      f.unit.keywords = f.unit.keywords.filter((k) => k !== 'barrier');
      ctx.ev.push({ t: 'barrier', unit: f.unit.uid });
      return 0;
    }
    f.unit.health -= amount;
  }
  ctx.ev.push({ t: 'damage', target: t, amount });
  if (sourceUnit && has(sourceUnit, 'lifebond')) heal(ctx, heroRef(sourceUnit.owner), amount);
  if (t.kind === 'unit' && sourceUnit && has(sourceUnit, 'web')) {
    const hit = findUnit(ctx.s, t.uid)?.unit;
    if (hit && !hit.frozen) freezeUnit(ctx, hit);
  }
  return amount;
}

export function freezeUnit(ctx: Ctx, u: Unit) {
  u.frozen = true;
  u.frozenTurn = ctx.s.turn;
  ctx.ev.push({ t: 'freeze', unit: u.uid });
}

export function heal(ctx: Ctx, t: TargetRef, amount: number) {
  if (amount <= 0) return;
  const obj = t.kind === 'hero' ? ctx.s.players[t.player] : findUnit(ctx.s, t.uid)?.unit;
  if (!obj || obj.health <= 0) return;
  const before = obj.health;
  obj.health = Math.min(obj.maxHealth, obj.health + amount);
  if (obj.health > before) ctx.ev.push({ t: 'heal', target: t, amount: obj.health - before });
}

export function drawCards(ctx: Ctx, pid: PlayerId, n: number) {
  const p = ctx.s.players[pid];
  for (let i = 0; i < n; i++) {
    const c = p.deck.shift();
    if (!c) {
      p.fatigue++;
      ctx.ev.push({ t: 'fatigue', player: pid, amount: p.fatigue });
      dealDamage(ctx, heroRef(pid), p.fatigue);
      continue;
    }
    if (p.hand.length >= ctx.db.rules.handLimit) {
      p.graveyard.push(c.cardId);
      ctx.ev.push({ t: 'burn', player: pid, cardId: c.cardId });
      continue;
    }
    p.hand.push(c);
    ctx.ev.push({ t: 'draw', player: pid, cardId: c.cardId });
  }
}

export function addCardToHand(ctx: Ctx, pid: PlayerId, cardId: string, echo = false) {
  const p = ctx.s.players[pid];
  if (p.hand.length >= ctx.db.rules.handLimit) {
    ctx.ev.push({ t: 'burn', player: pid, cardId });
    return;
  }
  p.hand.push({ uid: ctx.s.nextUid++, cardId, ...(echo ? { echo: true } : {}) });
  ctx.ev.push(echo ? { t: 'echo', player: pid, cardId } : { t: 'draw', player: pid, cardId });
}

export function summon(ctx: Ctx, pid: PlayerId, tokenId: string, src: Source) {
  const p = ctx.s.players[pid];
  if (p.board.length >= ctx.db.rules.boardSize) return;
  const def = cardDef(ctx, tokenId);
  if (!def) return;
  const u = makeUnit(ctx, def, pid);
  const at = findUnit(ctx.s, src.unitUid);
  let index = p.board.length;
  if (at && at.player === pid) index = at.index + 1;
  else if (src.unitIndex !== undefined) index = Math.min(src.unitIndex, p.board.length);
  p.board.splice(index, 0, u);
  ctx.ev.push({ t: 'summon', player: pid, unit: u.uid, cardId: u.cardId });
}
