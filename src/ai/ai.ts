import type { ContentDB } from '../content/db';
import { applyAction } from '../engine/engine';
import { nextRandom } from '../engine/rng';
import type { Action, GameState, PlayerId } from '../engine/types';
import { candidateActions } from './candidates';
import { DEFAULT_PERSONA, evaluate, type Persona } from './evaluate';

export type Difficulty = 'easy' | 'normal' | 'hard';
export const DIFFICULTIES: Difficulty[] = ['easy', 'normal', 'hard'];

export interface AIConfig {
  difficulty: Difficulty;
  persona?: Persona;
  /** Hard AI search budget per decision. */
  budgetMs?: number;
}

const END: Action = { type: 'endTurn' };
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

export function harderOf(d: Difficulty): Difficulty {
  return d === 'easy' ? 'normal' : 'hard';
}

/** Throw back expensive cards and spells costing 4+. */
export function aiMulligan(db: ContentDB, view: GameState, pid: PlayerId): Action {
  const replace = view.players[pid].hand
    .filter((c) => {
      const d = db.cards.get(c.cardId);
      return !!d && (d.cost >= 5 || (d.type !== 'unit' && d.cost >= 4));
    })
    .map((c) => c.uid);
  return { type: 'mulligan', player: pid, replace };
}

function greedy(db: ContentDB, s: GameState, persona: Persona, noise: number): Action {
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

function signature(s: GameState) {
  return s.players
    .map(
      (p) =>
        `${p.health}.${p.armor}.${p.mana}.${p.hand.length}|${p.board.map((u) => `${u.uid}:${u.health}:${u.attacksLeft}`).join(',')}`,
    )
    .join('/');
}

interface Node {
  s: GameState;
  first?: Action;
  score: number;
}

/**
 * 2-ply estimate: end the turn, let the opponent make its best visible attacks
 * (their hand is hidden, so only board actions), then evaluate for `me`.
 */
function replyScore(db: ContentDB, s: GameState, me: PlayerId, persona: Persona): number {
  let r = applyAction(db, s, END);
  if (r.error) return evaluate(db, s, me, persona);
  let cur = r.state;
  for (let step = 0; step < 8 && cur.phase === 'main' && cur.active !== me; step++) {
    const opp = cur.active;
    let best: GameState | null = null;
    let bestScore = evaluate(db, cur, opp) + 0.05;
    for (const a of candidateActions(db, cur)) {
      if (a.type !== 'attack') continue;
      r = applyAction(db, cur, a);
      if (r.error) continue;
      const sc = evaluate(db, r.state, opp);
      if (sc > bestScore) {
        bestScore = sc;
        best = r.state;
      }
    }
    if (!best) break;
    cur = best;
  }
  return evaluate(db, cur, me, persona);
}

/** Beam search over sequences of actions within the current turn. */
function beam(db: ContentDB, s: GameState, persona: Persona, budgetMs: number): Action {
  const me = s.active;
  const t0 = now();
  const WIDTH = 8;
  const EXPAND = 12;
  let best: { first: Action; score: number } = { first: END, score: replyScore(db, s, me, persona) + 0.05 };
  let frontier: Node[] = [{ s, score: evaluate(db, s, me, persona) }];
  for (let depth = 0; depth < 10 && frontier.length; depth++) {
    const next: Node[] = [];
    for (const n of frontier) {
      const kids: Node[] = [];
      for (const a of candidateActions(db, n.s)) {
        const r = applyAction(db, n.s, a);
        if (r.error) continue;
        kids.push({ s: r.state, first: n.first ?? a, score: evaluate(db, r.state, me, persona) });
      }
      kids.sort((x, y) => y.score - x.score);
      next.push(...kids.slice(0, EXPAND));
      if (now() - t0 > budgetMs) break;
    }
    next.sort((x, y) => y.score - x.score);
    const seen = new Set<string>();
    frontier = [];
    for (const n of next) {
      const sig = signature(n.s);
      if (seen.has(sig)) continue;
      seen.add(sig);
      frontier.push(n);
      if (frontier.length >= WIDTH) break;
    }
    for (const n of frontier) {
      if (!n.first) continue;
      const final = n.s.phase === 'over' ? n.score : replyScore(db, n.s, me, persona);
      if (final > best.score) best = { first: n.first, score: final };
    }
    if (now() - t0 > budgetMs) break;
  }
  return best.first;
}

/** Pick the next action for the active player. `view` should come from `viewFor` (no peeking). */
export function chooseAction(db: ContentDB, view: GameState, cfg: AIConfig): Action {
  if (view.phase !== 'main') return END;
  const persona = cfg.persona ?? DEFAULT_PERSONA;
  switch (cfg.difficulty) {
    case 'easy':
      return greedy(db, view, { ...persona, aggression: persona.aggression * 1.2 }, 14);
    case 'normal':
      return greedy(db, view, persona, 0);
    case 'hard':
      return beam(db, view, { ...persona, aggression: persona.aggression * 1.05 }, cfg.budgetMs ?? 600);
  }
}
