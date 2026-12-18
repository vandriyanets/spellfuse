import { cloneState } from './clone';
import { type GameState, HIDDEN, other, type PlayerId } from './types';

/** Hash constants (2^32 / golden ratio, Knuth's multiplier) that scramble the RNG state for a view. */
const GOLDEN_RATIO_32 = 0x9e3779b9;
const KNUTH_MULTIPLIER = 2654435761;
/** Used when the scrambled state happens to be 0 (mulberry32 needs a non-zero state). */
const FALLBACK_RNG_STATE = 7;

/** What `pid` is allowed to know: opponent hand, both decks and opponent glyphs are HIDDEN. */
export function viewFor(state: GameState, pid: PlayerId): GameState {
  const view = cloneState(state);
  const opponent = view.players[other(pid)];
  opponent.hand = opponent.hand.map((card) => ({ uid: card.uid, cardId: HIDDEN }));
  opponent.glyphs = opponent.glyphs.map((glyph) => ({ ...glyph, cardId: HIDDEN }));
  for (const player of view.players) {
    player.deck = player.deck.map((card) => ({ uid: card.uid, cardId: HIDDEN }));
  }
  // A view must not let the viewer predict the real random draws.
  view.rng = Math.imul(state.rng ^ GOLDEN_RATIO_32, KNUTH_MULTIPLIER) >>> 0 || FALLBACK_RNG_STATE;
  view.hidden = pid;
  return view;
}
