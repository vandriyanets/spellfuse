import type { Ctx } from './context';
import { drawCards } from './primitives';
import { isOver } from './queries/refs';
import { lastTurn } from './queries/rounds';
import { cleanup, runTriggers } from './resolution';
import { blessing, tickWheel } from './seasons';
import { type AttackMod, type GameState, other, type PlayerId } from './types';

/** Removes the temporary Attack modifiers that `expired` says are over, from every unit on the table. */
function expireMods(state: GameState, expired: (mod: AttackMod) => boolean): void {
  for (const player of state.players) {
    for (const unit of player.board) {
      unit.mods = unit.mods.filter((mod) => !expired(mod));
    }
  }
}

export function startTurn(ctx: Ctx, pid: PlayerId): void {
  const { state } = ctx;
  const { rules } = ctx.db;
  state.turn++;
  state.active = pid;
  const player = state.players[pid];
  player.maxMana = Math.min(rules.maxMana, player.maxMana + 1);
  player.locked = player.lockNext;
  player.lockNext = 0;
  player.mana = Math.max(0, player.maxMana - player.locked);
  player.heroPowerUsed = false;
  player.heroAttacksLeft = 1;
  player.fusionsThisTurn = 0;
  player.altar = null;
  player.spellsThisTurn = 0;
  player.spellDiscount = 0;
  expireMods(state, (mod) => mod.expires === 'start-of' && mod.player === pid);
  for (const unit of player.board) {
    unit.attacksLeft = 1;
  }
  ctx.events.push({ type: 'turn', player: pid, turn: state.turn });
  if (state.turn > 1 || rules.firstTurnDraw) {
    drawCards(ctx, pid, 1);
  }
  cleanup(ctx);
  tickWheel(ctx, pid);
  cleanup(ctx);
  runTriggers(ctx, pid, 'dawn');
  cleanup(ctx);
}

export function endTurn(ctx: Ctx): void {
  const { state } = ctx;
  const pid = state.active;
  const player = state.players[pid];
  const duskArmor = blessing(ctx, pid)?.duskArmor ?? 0;
  if (duskArmor) {
    player.armor += duskArmor;
    ctx.events.push({ type: 'armor', player: pid, amount: duskArmor });
  }
  runTriggers(ctx, pid, 'dusk');
  cleanup(ctx);
  if (isOver(state)) {
    return;
  }
  player.hand = player.hand.filter((card) => !card.echo);
  expireMods(state, (mod) => mod.expires === 'end-of-turn');
  for (const unit of player.board) {
    if (unit.frozen && unit.frozenTurn < state.turn) {
      unit.frozen = false;
    }
  }
  player.locked = 0;
  player.altar = null; // the Altar cools down at the end of its owner's turn
  if (state.turn >= lastTurn(ctx.db.rules)) {
    state.phase = 'over';
    state.winner = 'draw';
    ctx.events.push({ type: 'gameOver', winner: 'draw' });
    return;
  }
  startTurn(ctx, other(pid));
}
