/**
 * Every DOM selector the smoke test relies on, in one place.
 * Components expose state as data-* attributes (class names are hashed by CSS Modules).
 */
const hand = '[data-testid="hand"]';
const mine = '[data-testid="lane-mine"]';
const theirs = '[data-testid="lane-theirs"]';

export const S = {
  endTurnReady: '[data-testid="end-turn"]:not([disabled])',
  endTurn: '[data-testid="end-turn"]',
  gameOver: '[data-testid="game-over"] h1',
  thinking: '[data-testid="ai-thinking"]',
  playableHandCard: `${hand} [data-hand-card][data-playable]`,
  handCard: `${hand} [data-hand-card]`,
  handCandidate: `${hand} [data-hand-card][data-candidate]`,
  primaryChip: '[data-testid="card-actions"] button[data-variant="primary"]:not([disabled])',
  anyCandidate: '[data-unit][data-candidate]:not([inert]), [data-hero][data-candidate] button',
  readyAttacker: `${mine} [data-unit][data-can-attack]:not([inert])`,
  enemyHeroCandidate: '[data-testid="opponent-row"] [data-hero][data-candidate] button',
  enemyUnitCandidate: `${theirs} [data-unit][data-candidate]`,
  myUnitCandidate: `${mine} [data-unit][data-candidate]`,
  myAscendedUnit: `${mine} [data-unit][data-ascended]`,
  pickButton: '[data-pick]',
};
