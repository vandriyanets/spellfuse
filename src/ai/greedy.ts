import type { ContentDB } from '../content/db';
import { applyAction } from '../engine';
import { nextRandom } from '../engine/rng';
import type { Action, GameState } from '../engine/types';
import { candidateActions } from './candidates';
import { END } from './end';
import { evaluate, type Persona } from './evaluate';

/** One-ply search: take the single action that improves the evaluation most (with optional noise for Easy). */
export function greedy(db: ContentDB, s: GameState, persona: Persona, noise: number): Action {
  const me = s.active;
  let best = END;
  let bestScore = evaluate(db, s, me, persona) + 0.05;
  let seed = s.rng ^ (s.turn * 7919);
  for (const a of candidateActions(db, s)) {
    const r = applyAction(db, s, a);
    if (r.error) continue;
    let score = evaluate(db, r.state, me, persona);
    if (noise) {
      const [v, n] = nextRandom(seed);
      seed = n;
      score += (v - 0.5) * noise;
    }
    if (score > bestScore) {
      bestScore = score;
      best = a;
    }
  }
  return best;
}
