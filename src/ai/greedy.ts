import type { ContentDB } from '../content/db';
import { applyAction } from '../engine';
import { nextRandom } from '../engine/rng';
import type { Action, GameState } from '../engine/types';
import { candidateActions } from './candidates';
import { END } from './end';
import { evaluate, type Persona } from './evaluate';
import { SEARCH } from './weights';

/** Centres a random value in [0, 1) around 0. */
const NOISE_CENTRE = 0.5;

/** One-ply search: take the single action that improves the evaluation most (with optional noise for Easy). */
export function greedy(db: ContentDB, state: GameState, persona: Persona, noise: number): Action {
  const me = state.active;
  let best = END;
  let bestScore = evaluate(db, state, me, persona) + SEARCH.minimumGain;
  let seed = state.rng ^ (state.turn * SEARCH.noiseSeedPrime);
  for (const action of candidateActions(db, state)) {
    const result = applyAction(db, state, action);
    if (result.error) {
      continue;
    }
    let score = evaluate(db, result.state, me, persona);
    if (noise) {
      const [random, nextSeed] = nextRandom(seed);
      seed = nextSeed;
      score += (random - NOISE_CENTRE) * noise;
    }
    if (score > bestScore) {
      bestScore = score;
      best = action;
    }
  }
  return best;
}
