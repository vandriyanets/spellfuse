import type { GameState, PlayerState, Unit } from './types';

const cloneUnit = (u: Unit): Unit => ({
  ...u,
  keywords: u.keywords.slice(),
  infusions: u.infusions.slice(),
  mods: u.mods.slice(),
  // effects are treated as immutable data and shared
});

const clonePlayer = (p: PlayerState): PlayerState => ({
  ...p,
  deck: p.deck.slice(),
  hand: p.hand.slice(),
  board: p.board.map(cloneUnit),
  glyphs: p.glyphs.slice(),
  graveyard: p.graveyard.slice(),
  weapon: p.weapon && { ...p.weapon, keywords: p.weapon.keywords.slice() },
  season: p.season && { ...p.season, buried: p.season.buried.slice() },
  stats: {
    ...p.stats,
    played: p.stats.played.slice(),
    reactions: p.stats.reactions.slice(),
  },
});

/** Fast structural clone. CardInst / GlyphInst / AttackMod objects are immutable and shared. */
export function cloneState(s: GameState): GameState {
  return { ...s, players: [clonePlayer(s.players[0]), clonePlayer(s.players[1])] };
}
