import type { Ctx } from './context';
import { drawCards } from './primitives';
import { cleanup, runTriggers } from './resolution';
import { blessing, tickWheel } from './seasons';
import { other, type PlayerId } from './types';

export function startTurn(ctx: Ctx, pid: PlayerId) {
  const s = ctx.s;
  const rules = ctx.db.rules;
  s.turn++;
  s.active = pid;
  const p = s.players[pid];
  p.maxMana = Math.min(rules.maxMana, p.maxMana + 1);
  p.locked = p.lockNext;
  p.lockNext = 0;
  p.mana = Math.max(0, p.maxMana - p.locked);
  p.heroPowerUsed = false;
  p.heroAttacksLeft = 1;
  p.fusionsThisTurn = 0;
  p.altar = null;
  p.spellsThisTurn = 0;
  p.spellDiscount = 0;
  for (const q of s.players) {
    for (const u of q.board) u.mods = u.mods.filter((m) => !(m.expires === 'start-of' && m.player === pid));
  }
  for (const u of p.board) u.attacksLeft = 1;
  ctx.ev.push({ t: 'turn', player: pid, turn: s.turn });
  if (s.turn > 1 || rules.firstTurnDraw) drawCards(ctx, pid, 1);
  cleanup(ctx);
  tickWheel(ctx, pid);
  cleanup(ctx);
  runTriggers(ctx, pid, 'dawn');
  cleanup(ctx);
}

export function endTurn(ctx: Ctx) {
  const s = ctx.s;
  const pid = s.active;
  const p = s.players[pid];
  const armor = blessing(ctx, pid)?.duskArmor ?? 0;
  if (armor) {
    p.armor += armor;
    ctx.ev.push({ t: 'armor', player: pid, amount: armor });
  }
  runTriggers(ctx, pid, 'dusk');
  cleanup(ctx);
  if (s.phase === 'over') return;
  p.hand = p.hand.filter((c) => !c.echo);
  for (const q of s.players)
    for (const u of q.board) u.mods = u.mods.filter((m) => m.expires !== 'end-of-turn');
  for (const u of p.board) if (u.frozen && u.frozenTurn < s.turn) u.frozen = false;
  p.locked = 0;
  p.altar = null; // the Altar cools down at the end of its owner's turn
  if (s.turn >= ctx.db.rules.turnCap * 2) {
    s.phase = 'over';
    s.winner = 'draw';
    ctx.ev.push({ t: 'gameOver', winner: 'draw' });
    return;
  }
  startTurn(ctx, other(pid));
}
