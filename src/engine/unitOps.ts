import type { Keyword } from '../content/schema';
import { type Ctx, cardDef } from './context';
import { makeUnit } from './primitives';
import { findUnit } from './queries/refs';
import type { Unit } from './types';

export function hushUnit(ctx: Ctx, u: Unit) {
  const def = cardDef(ctx, u.cardId);
  u.keywords = [];
  u.effects = [];
  u.attunement = 0;
  u.infusions = [];
  u.ascended = false;
  u.mods = [];
  u.frozen = false;
  u.attack = def?.attack ?? 0;
  u.maxHealth = def?.health ?? 1;
  u.health = Math.min(u.health, u.maxHealth);
  u.hushed = true;
  ctx.ev.push({ t: 'hush', unit: u.uid });
}

export function bounceUnit(ctx: Ctx, u: Unit) {
  const p = ctx.s.players[u.owner];
  p.board = p.board.filter((x) => x.uid !== u.uid);
  ctx.ev.push({ t: 'bounce', player: u.owner, unit: u.uid, cardId: u.cardId });
  if (p.hand.length < ctx.db.rules.handLimit) p.hand.push({ uid: ctx.s.nextUid++, cardId: u.cardId });
  else p.graveyard.push(u.cardId);
}

export function transformUnit(ctx: Ctx, u: Unit, tokenId: string) {
  const def = cardDef(ctx, tokenId);
  const f = findUnit(ctx.s, u.uid);
  if (!def || !f) return;
  const nu = makeUnit(ctx, def, u.owner);
  ctx.s.players[f.player].board[f.index] = nu;
  ctx.ev.push({ t: 'transform', unit: nu.uid, cardId: def.id });
}

export function addKeyword(u: Unit, k: Keyword) {
  if (!u.keywords.includes(k)) u.keywords.push(k);
}
