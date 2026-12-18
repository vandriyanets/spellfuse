import type { ContentDB } from '../../content/db';
import { attackTargets, canAttack, canFuse, canHeroAttack, heroAttackTargets } from '../../engine';
import { type Action, type GameState, HIDDEN } from '../../engine/types';
import { cardActions } from './card';
import { altarActions, fusionActions } from './fusion';
import { targetsFor } from './targets';
import { type CandidateOptions, DEFAULT_CANDIDATE_OPTIONS, type KnownCard } from './types';

export type { CandidateOptions } from './types';

/** The active player's hand cards the AI can see and knows. */
function knownHand(db: ContentDB, state: GameState): KnownCard[] {
  return state.players[state.active].hand.flatMap((inst) => {
    const def = inst.cardId === HIDDEN ? undefined : db.cards.get(inst.cardId);
    return def ? [{ inst, def }] : [];
  });
}

function heroPowerActions(db: ContentDB, state: GameState, options: CandidateOptions): Action[] {
  const player = state.players[state.active];
  const hero = db.heroes.get(player.heroId);
  if (!hero || player.heroPowerUsed || player.mana < db.rules.heroPowerCost) {
    return [];
  }
  const request = {
    pid: state.active,
    effects: hero.power.effects,
    kind: 'power',
    limit: options.targetLimit,
  } as const;
  return (targetsFor(db, state, request) ?? []).map((target): Action => ({ type: 'heroPower', target }));
}

function attackActions(state: GameState): Action[] {
  const pid = state.active;
  const unitAttacks = state.players[pid].board
    .filter((unit) => canAttack(state, unit))
    .flatMap((unit) =>
      attackTargets(state, unit).map((target): Action => ({ type: 'attack', attacker: unit.uid, target })),
    );
  const heroAttacks = canHeroAttack(state, pid)
    ? heroAttackTargets(state, pid).map((target): Action => ({ type: 'heroAttack', target }))
    : [];
  return [...unitAttacks, ...heroAttacks];
}

/** Plausible actions for the active player (excluding endTurn). Some may still be illegal. */
export function candidateActions(
  db: ContentDB,
  state: GameState,
  options: CandidateOptions = DEFAULT_CANDIDATE_OPTIONS,
): Action[] {
  if (state.phase !== 'main') {
    return [];
  }
  const player = state.players[state.active];
  const hand = knownHand(db, state);
  const actions = hand.flatMap((card) => cardActions(db, state, card, options));
  if (player.fusionsThisTurn < db.rules.fusionsPerTurn) {
    const spells = hand.filter((card) => canFuse(card.def));
    actions.push(...fusionActions(db, state, spells, options));
    actions.push(...altarActions(db, state, spells, options));
  }
  return [...actions, ...heroPowerActions(db, state, options), ...attackActions(state)];
}
