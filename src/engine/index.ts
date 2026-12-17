/** Public API of the rules engine. Everything outside src/engine imports from here. */
import type { ContentDB } from '../content/db';
import { applyAction } from './apply';
import { newGame } from './setup';
import type { Action, GameConfig, GameState } from './types';
import { viewFor } from './view';

export { applyAction } from './apply';
export { RuleError, type SourceKind } from './context';
export {
  canFuse,
  costOf,
  fusionCost,
  reactionFor,
  reactionKeyFor,
  spellCost,
  spellFusionCost,
} from './queries/costs';
export { alive, atk, attunementOf, findUnit, has, heroRef, isOver, sameRef, unitRef } from './queries/refs';
export {
  attackTargets,
  canAttack,
  canHeroAttack,
  heroAttackTargets,
  pickCandidates,
  pickSpecOf,
} from './queries/targets';
export { newGame } from './setup';
export * from './types';
export { viewFor } from './view';
export { canWield } from './weapons';

/** Convenience wrapper binding a content DB. */
export function makeEngine(db: ContentDB) {
  return {
    db,
    newGame: (cfg: GameConfig) => newGame(db, cfg),
    apply: (s: GameState, a: Action) => applyAction(db, s, a),
    view: viewFor,
  };
}
export type Engine = ReturnType<typeof makeEngine>;
