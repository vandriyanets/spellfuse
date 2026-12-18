import { validatePick } from '../actions/common';
import { type Ctx, fail } from '../context';
import { runEffects } from '../effects';
import { cleanup } from '../resolution';
import type { Action } from '../types';

export function doHeroPower(ctx: Ctx, action: Extract<Action, { type: 'heroPower' }>): void {
  const { state, db } = ctx;
  const pid = state.active;
  const player = state.players[pid];
  const hero = db.heroes.get(player.heroId) ?? fail('unknownHero');
  if (player.heroPowerUsed) {
    fail('powerUsed');
  }
  if (player.mana < db.rules.heroPowerCost) {
    fail('notEnoughMana');
  }
  const summons = hero.power.effects.some((effect) => effect.do === 'summon');
  if (summons && player.board.length >= db.rules.boardSize) {
    fail('boardFull');
  }
  const effects = hero.power.effects;
  const target = validatePick(ctx, { pid, effects, target: action.target, kind: 'power', required: true });
  player.mana -= db.rules.heroPowerCost;
  player.heroPowerUsed = true;
  player.stats.heroPowers++;
  ctx.events.push({ type: 'power', player: pid, heroId: hero.id });
  runEffects(ctx, effects, { kind: 'power', player: pid }, target);
  cleanup(ctx);
}
