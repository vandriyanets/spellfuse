import type { ContentDB } from '../content/db';
import { applyAction } from '../engine';
import type { Action, GameState, PlayerId, PlayerState } from '../engine/types';
import { candidateActions } from './candidates';
import { END } from './end';
import { evaluate, type Persona } from './evaluate';

const weaponSig = (p: PlayerState) =>
  p.weapon ? `${p.weapon.cardId}:${p.weapon.attack}:${p.weapon.durability}:${p.heroAttacksLeft}` : '-';

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

function signature(s: GameState) {
  return s.players
    .map(
      (p) =>
        `${p.health}.${p.armor}.${p.mana}.${p.hand.length}.${weaponSig(p)}|${p.board.map((u) => `${u.uid}:${u.health}:${u.attacksLeft}`).join(',')}`,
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
      if (a.type !== 'attack' && a.type !== 'heroAttack') continue;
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
export function beam(db: ContentDB, s: GameState, persona: Persona, budgetMs: number): Action {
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
