import { cloneState } from './clone';
import { type GameState, HIDDEN, other, type PlayerId } from './types';

/** What `pid` is allowed to know: opponent hand, both decks and opponent glyphs are HIDDEN. */
export function viewFor(s: GameState, pid: PlayerId): GameState {
  const v = cloneState(s);
  const op = v.players[other(pid)];
  op.hand = op.hand.map((c) => ({ uid: c.uid, cardId: HIDDEN }));
  op.glyphs = op.glyphs.map((g) => ({ ...g, cardId: HIDDEN }));
  for (const p of v.players) p.deck = p.deck.map((c) => ({ uid: c.uid, cardId: HIDDEN }));
  v.rng = Math.imul(s.rng ^ 0x9e3779b9, 2654435761) >>> 0 || 7;
  v.hidden = pid;
  return v;
}
