import type { GameState, PlayerState, Unit } from './types';

const cloneUnit = (unit: Unit): Unit => ({
  ...unit,
  keywords: unit.keywords.slice(),
  infusions: unit.infusions.slice(),
  mods: unit.mods.slice(),
  // effects are treated as immutable data and shared
});

const clonePlayer = (player: PlayerState): PlayerState => ({
  ...player,
  deck: player.deck.slice(),
  hand: player.hand.slice(),
  board: player.board.map(cloneUnit),
  glyphs: player.glyphs.slice(),
  graveyard: player.graveyard.slice(),
  weapon: player.weapon && { ...player.weapon, keywords: player.weapon.keywords.slice() },
  season: player.season && { ...player.season, buried: player.season.buried.slice() },
  stats: {
    ...player.stats,
    played: player.stats.played.slice(),
    reactions: player.stats.reactions.slice(),
  },
});

/** Fast structural clone. CardInst / GlyphInst / AttackMod objects are immutable and shared. */
export function cloneState(state: GameState): GameState {
  return { ...state, players: [clonePlayer(state.players[0]), clonePlayer(state.players[1])] };
}
