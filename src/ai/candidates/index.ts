import type { ContentDB } from '../../content/db';
import type { CardDef } from '../../content/schema';
import { attackTargets, canAttack, canHeroAttack, heroAttackTargets } from '../../engine';
import { type Action, type GameState, HIDDEN } from '../../engine/types';
import { cardActions } from './card';
import { altarActions, fusionActions } from './fusion';
import { targetsFor } from './targets';

export interface CandidateOptions {
  targetLimit: number;
  fusionTargetLimit: number;
}

const DEFAULTS: CandidateOptions = { targetLimit: 6, fusionTargetLimit: 2 };

/** Plausible actions for the active player (excluding endTurn). Some may still be illegal. */
export function candidateActions(db: ContentDB, s: GameState, opts: CandidateOptions = DEFAULTS): Action[] {
  const out: Action[] = [];
  if (s.phase !== 'main') return out;
  const pid = s.active;
  const p = s.players[pid];
  const rules = db.rules;
  const spells: { uid: number; def: CardDef }[] = [];

  for (const inst of p.hand) {
    if (inst.cardId === HIDDEN) continue;
    const def = db.cards.get(inst.cardId);
    if (!def) continue;
    if (def.type === 'spell' && !def.noFuse && def.cost > 0) spells.push({ uid: inst.uid, def });
    out.push(...cardActions(db, s, inst, def, opts));
  }

  if (p.fusionsThisTurn < rules.fusionsPerTurn) {
    out.push(...fusionActions(db, s, spells, opts));
    out.push(...altarActions(db, s, spells, opts));
  }

  // Hero power
  const hero = db.heroes.get(p.heroId);
  if (hero && !p.heroPowerUsed && p.mana >= rules.heroPowerCost) {
    for (const target of targetsFor(db, s, pid, hero.power.effects, 'power', opts.targetLimit) ?? []) {
      out.push({ type: 'heroPower', target });
    }
  }

  // Attacks
  for (const u of p.board) {
    if (!canAttack(s, u)) continue;
    for (const target of attackTargets(s, u)) out.push({ type: 'attack', attacker: u.uid, target });
  }
  if (canHeroAttack(s, pid))
    for (const target of heroAttackTargets(s, pid)) out.push({ type: 'heroAttack', target });
  return out;
}
