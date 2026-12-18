/**
 * Every DOM selector the smoke test relies on, in one place.
 * Components expose state as data-* attributes (class names are hashed by CSS Modules).
 */
const hand = '[data-testid="hand"]';
const mine = '[data-testid="lane-mine"]';
const theirs = '[data-testid="lane-theirs"]';

export const SELECTORS = {
  endTurnReady: '[data-testid="end-turn"]:not([disabled])',
  endTurn: '[data-testid="end-turn"]',
  gameOver: '[data-testid="game-over"] h1',
  thinking: '[data-testid="ai-thinking"]',
  playableHandCard: `${hand} [data-hand-card][data-playable]`,
  handCard: `${hand} [data-hand-card]`,
  handFusable: `${hand} [data-hand-card][data-fusable]`,
  altarCharged: '[data-testid="fusion-altar"][data-state="charged"]',
  altarSpent: '[data-testid="fusion-altar"][data-state="spent"]',
  /** The main button of the highlighted action rune (Play, Cast, or Fuse when the Altar holds a partner). */
  primaryChip: '[data-testid="card-actions"] [data-primary] > button:first-child:not([disabled])',
  cardActions: '[data-testid="card-actions"]',
  anyCandidate: '[data-unit][data-candidate]:not([inert]), [data-hero][data-candidate] button',
  readyAttacker: `${mine} [data-unit][data-can-attack]:not([inert])`,
  enemyHeroCandidate: '[data-testid="opponent-row"] [data-hero][data-candidate] button',
  enemyUnitCandidate: `${theirs} [data-unit][data-candidate]`,
  myUnitCandidate: `${mine} [data-unit][data-candidate]`,
  myAscendedUnit: `${mine} [data-unit][data-ascended]`,
  pickButton: '[data-pick]',
};
