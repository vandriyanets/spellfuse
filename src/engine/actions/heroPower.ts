import { validatePick } from '../actions/common';
import { type Ctx, fail } from '../context';
import { runEffects } from '../effects';
import { cleanup } from '../resolution';
import type { Action } from '../types';

export function doHeroPower(ctx: Ctx, act: Extract<Action, { type: 'heroPower' }>) {
  const s = ctx.s;
  const db = ctx.db;
  const pid = s.active;
  const p = s.players[pid];
  const hero = db.heroes.get(p.heroId) ?? fail('Unknown hero');
  if (p.heroPowerUsed) fail('Hero power already used this turn');
  if (p.mana < db.rules.heroPowerCost) fail('Not enough mana');
  if (hero.power.effects.some((e) => e.do === 'summon') && p.board.length >= db.rules.boardSize) {
    fail('Your board is full');
  }
  const target = validatePick(ctx, pid, hero.power.effects, act.target, 'power', true);
  p.mana -= db.rules.heroPowerCost;
  p.heroPowerUsed = true;
  p.stats.heroPowers++;
  ctx.ev.push({ t: 'power', player: pid, heroId: hero.id });
  runEffects(ctx, hero.power.effects, { kind: 'power', player: pid }, target);
  cleanup(ctx);
}
