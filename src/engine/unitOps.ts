import type { Keyword } from '../content/schema';
import { type Ctx, cardDef } from './context';
import { makeUnit } from './primitives';
import { findUnit } from './queries/refs';
import type { Unit } from './types';

export function hushUnit(ctx: Ctx, unit: Unit): void {
  const def = cardDef(ctx, unit.cardId);
  unit.keywords = [];
  unit.effects = [];
  unit.attunement = 0;
  unit.infusions = [];
  unit.ascended = false;
  unit.mods = [];
  unit.frozen = false;
  unit.attack = def?.attack ?? 0;
  unit.maxHealth = def?.health ?? 1;
  unit.health = Math.min(unit.health, unit.maxHealth);
  unit.hushed = true;
  ctx.events.push({ type: 'hush', unit: unit.uid });
}

/** Returns a unit to its owner's hand. With a full hand the card is lost (see docs/CODE_REVIEW.md: no burn event). */
export function bounceUnit(ctx: Ctx, unit: Unit): void {
  const player = ctx.state.players[unit.owner];
  player.board = player.board.filter((each) => each.uid !== unit.uid);
  ctx.events.push({ type: 'bounce', player: unit.owner, unit: unit.uid, cardId: unit.cardId });
  if (player.hand.length < ctx.db.rules.handLimit) {
    player.hand.push({ uid: ctx.state.nextUid++, cardId: unit.cardId });
  } else {
    player.graveyard.push(unit.cardId);
  }
}

export function transformUnit(ctx: Ctx, unit: Unit, tokenId: string): void {
  const def = cardDef(ctx, tokenId);
  const found = findUnit(ctx.state, unit.uid);
  if (!def || !found) {
    return;
  }
  const replacement = makeUnit(ctx, def, unit.owner);
  ctx.state.players[found.player].board[found.index] = replacement;
  ctx.events.push({ type: 'transform', unit: replacement.uid, cardId: def.id });
}

export function addKeyword(unit: Unit, keyword: Keyword): void {
  if (!unit.keywords.includes(keyword)) {
    unit.keywords.push(keyword);
  }
}
