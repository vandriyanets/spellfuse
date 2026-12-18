/** Public API of the rules engine. Everything outside src/engine imports from here. */
export { applyAction } from './apply';
export { RuleError, type SourceKind } from './context';
export { RULE_ERROR_CODES, type RuleErrorCode, type RuleErrorInfo } from './errors';
export {
  canFuse,
  costOf,
  fusionCost,
  reactionFor,
  reactionKeyFor,
  spellCost,
  spellFusionCost,
} from './queries/costs';
export {
  alive,
  attackOf,
  attunementOf,
  findUnit,
  handCardOf,
  has,
  heroRef,
  isOver,
  sameRef,
  unitRef,
} from './queries/refs';
export { lastTurn, roundOf, TURNS_PER_ROUND, turnsPerPlayer } from './queries/rounds';
export {
  attackTargets,
  canAttack,
  canHeroAttack,
  heroAttackTargets,
  pickCandidates,
  pickSpecOf,
} from './queries/targets';
export { type DeckEntry, newGame, playerConfigOf } from './setup';
export * from './types';
export { viewFor } from './view';
export { canWield } from './weapons';
