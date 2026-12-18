import type { ContentDB } from '../content/db';
import { applyAction } from '../engine';
import type { Action, GameState, PlayerId, PlayerState } from '../engine/types';
import { candidateActions } from './candidates';
import { END } from './end';
import { evaluate, type Persona } from './evaluate';
import { SEARCH } from './weights';

const weaponSignature = (player: PlayerState): string => {
  const weapon = player.weapon;
  return weapon ? `${weapon.cardId}:${weapon.attack}:${weapon.durability}:${player.heroAttacksLeft}` : '-';
};

const now = (): number => (typeof performance !== 'undefined' ? performance.now() : Date.now());

/** Two states with the same signature play out the same for the search, so only one is kept. */
function signature(state: GameState): string {
  return state.players
    .map((player) => {
      const board = player.board.map((unit) => `${unit.uid}:${unit.health}:${unit.attacksLeft}`).join(',');
      return `${player.health}.${player.armor}.${player.mana}.${player.hand.length}.${weaponSignature(player)}|${board}`;
    })
    .join('/');
}

interface SearchNode {
  state: GameState;
  /** The first action of the sequence that led here (what the AI would play now). */
  first?: Action;
  score: number;
}

/** The enemy's best visible attack from `state`, or null when none improves their position. */
function bestEnemyAttack(db: ContentDB, state: GameState): GameState | null {
  const enemy = state.active;
  let best: GameState | null = null;
  let bestScore = evaluate(db, state, enemy) + SEARCH.minimumGain;
  for (const action of candidateActions(db, state)) {
    if (action.type !== 'attack' && action.type !== 'heroAttack') {
      continue;
    }
    const result = applyAction(db, state, action);
    if (result.error) {
      continue;
    }
    const score = evaluate(db, result.state, enemy);
    if (score > bestScore) {
      bestScore = score;
      best = result.state;
    }
  }
  return best;
}

/**
 * 2-ply estimate: end the turn, let the opponent make its best visible attacks
 * (their hand is hidden, so only board actions), then evaluate for `me`.
 */
function replyScore(db: ContentDB, state: GameState, me: PlayerId, persona: Persona): number {
  const ended = applyAction(db, state, END);
  if (ended.error) {
    return evaluate(db, state, me, persona);
  }
  let current = ended.state;
  for (
    let step = 0;
    step < SEARCH.replyAttacks && current.phase === 'main' && current.active !== me;
    step++
  ) {
    const next = bestEnemyAttack(db, current);
    if (!next) {
      break;
    }
    current = next;
  }
  return evaluate(db, current, me, persona);
}

const byScore = (left: SearchNode, right: SearchNode): number => right.score - left.score;

/** The best few children of a node, scored for `me`. */
function expand(db: ContentDB, node: SearchNode, me: PlayerId, persona: Persona): SearchNode[] {
  const children: SearchNode[] = [];
  for (const action of candidateActions(db, node.state)) {
    const result = applyAction(db, node.state, action);
    if (!result.error) {
      const score = evaluate(db, result.state, me, persona);
      children.push({ state: result.state, first: node.first ?? action, score });
    }
  }
  return children.sort(byScore).slice(0, SEARCH.beamExpand);
}

/** The best distinct states, at most the beam width. */
function prune(candidates: SearchNode[]): SearchNode[] {
  const seen = new Set<string>();
  const kept: SearchNode[] = [];
  for (const node of candidates.sort(byScore)) {
    const key = signature(node.state);
    if (!seen.has(key)) {
      seen.add(key);
      kept.push(node);
      if (kept.length >= SEARCH.beamWidth) {
        break;
      }
    }
  }
  return kept;
}

interface Best {
  first: Action;
  score: number;
}

interface Search {
  db: ContentDB;
  me: PlayerId;
  persona: Persona;
}

/** The frontier's best first action once the enemy has replied, if it beats `best`. */
function improve({ db, me, persona }: Search, frontier: SearchNode[], best: Best): Best {
  let improved = best;
  for (const node of frontier) {
    if (!node.first) {
      continue;
    }
    const final = node.state.phase === 'over' ? node.score : replyScore(db, node.state, me, persona);
    if (final > improved.score) {
      improved = { first: node.first, score: final };
    }
  }
  return improved;
}

/** Beam search over sequences of actions within the current turn. */
export function beam(db: ContentDB, state: GameState, persona: Persona, budgetMs: number): Action {
  const me = state.active;
  const startedAt = now();
  const outOfTime = () => now() - startedAt > budgetMs;
  let best: Best = { first: END, score: replyScore(db, state, me, persona) + SEARCH.minimumGain };
  let frontier: SearchNode[] = [{ state, score: evaluate(db, state, me, persona) }];
  for (let depth = 0; depth < SEARCH.beamMaxDepth && frontier.length; depth++) {
    const next: SearchNode[] = [];
    for (const node of frontier) {
      next.push(...expand(db, node, me, persona));
      if (outOfTime()) {
        break;
      }
    }
    frontier = prune(next);
    best = improve({ db, me, persona }, frontier, best);
    if (outOfTime()) {
      break;
    }
  }
  return best.first;
}
