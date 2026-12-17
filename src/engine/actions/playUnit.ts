import { handCard, removeFromHand, validatePick } from '../actions/common';
import { type Ctx, fail } from '../context';
import { runEffects, unitSource } from '../effects';
import { makeUnit } from '../primitives';
import { costOf } from '../queries/costs';
import { findUnit } from '../queries/refs';
import { cleanup, fireGlyphs } from '../resolution';
import { blessing } from '../seasons';
import { type Action, other } from '../types';

export function doPlayUnit(ctx: Ctx, act: Extract<Action, { type: 'playUnit' }>) {
  const s = ctx.s;
  const pid = s.active;
  const p = s.players[pid];
  const { inst, def } = handCard(ctx, p, act.uid);
  if (def.type !== 'unit') fail('That is not a unit');
  if (p.board.length >= ctx.db.rules.boardSize) fail('Your board is full');
  const cost = costOf(ctx.db, inst);
  if (p.mana < cost) fail('Not enough mana');
  const arrive = def.effects.filter((e) => e.on === 'arrive');
  const target = validatePick(ctx, pid, arrive, act.target, 'unit', false);
  p.mana -= cost;
  removeFromHand(p, inst.uid);
  const u = makeUnit(ctx, def, pid);
  const spring = blessing(ctx, pid)?.unitHealth ?? 0;
  u.health += spring;
  u.maxHealth += spring;
  const slot = Math.max(0, Math.min(act.slot ?? p.board.length, p.board.length));
  p.board.splice(slot, 0, u);
  p.stats.played.push(def.id);
  ctx.ev.push({ t: 'play', player: pid, cardId: def.id, uid: u.uid });
  if (spring) ctx.ev.push({ t: 'buff', unit: u.uid, attack: 0, health: spring });
  runEffects(ctx, arrive, unitSource(u), target);
  cleanup(ctx);
  if (findUnit(s, u.uid)) {
    fireGlyphs(ctx, other(pid), 'enemy-unit-played', { triggerUnit: u.uid, triggerCard: def.id });
    cleanup(ctx);
  }
}
