/** Every DOM selector the smoke test relies on, in one place. */
export const S = {
  endTurnReady: '.end-turn:not([disabled])',
  endTurn: '.end-turn',
  gameOver: '.overlay h1',
  thinking: '.thinking',
  playableHandCard: '.hand .card.playable',
  handCard: '.hand .card',
  handCandidate: '.hand .card.candidate',
  primaryChip: '.chips .btn.primary:not([disabled])',
  anyCandidate: '.unit.candidate:not([inert]), .hero.candidate .portrait',
  readyAttacker: '.lane.mine .unit.can-attack:not([inert])',
  enemyHeroCandidate: '.side.top .hero.candidate .portrait',
  enemyUnitCandidate: '.lane.theirs .unit.candidate',
  myUnitCandidate: '.lane.mine .unit.candidate',
  myAscendedUnit: '.lane.mine .unit.ascended',
  pickButton: '.pick',
};
