import type { Effect, Element, Keyword, Season } from '../../content/schema';

export type PlayerId = 0 | 1;
export const other = (pid: PlayerId): PlayerId => (pid === 0 ? 1 : 0);
/** Both seats, in order. */
export const PLAYER_IDS: readonly PlayerId[] = [0, 1];
/** Seat 0 for even indexes, seat 1 for odd ones (who goes first in a series of games). */
export const alternatingPlayer = (index: number): PlayerId => (index % 2 === 0 ? 0 : 1);

export type TargetRef = { kind: 'hero'; player: PlayerId } | { kind: 'unit'; uid: number };

/** Hidden cards (opponent hand, decks, opponent glyphs) in a player's view use this id. */
export const HIDDEN = 'hidden';

export interface CardInst {
  uid: number;
  cardId: string;
  /** Echo copy: costs more and vanishes at end of turn. */
  echo?: boolean;
}

export interface AttackMod {
  attack: number;
  /** 'end-of-turn' expires at the end of the current turn; 'start-of' expires when `player` starts a turn. */
  expires: 'end-of-turn' | 'start-of';
  player: PlayerId;
}

export interface Unit {
  uid: number;
  cardId: string;
  owner: PlayerId;
  attack: number;
  health: number;
  maxHealth: number;
  keywords: Keyword[];
  attunement: number;
  effects: Effect[];
  infusions: Element[];
  ascended: boolean;
  hushed: boolean;
  frozen: boolean;
  frozenTurn: number;
  attacksLeft: number;
  summonedTurn: number;
  mods: AttackMod[];
}

/** The weapon a mage is holding: the hero attacks with its Attack, and each attack costs 1 Durability. */
export interface Weapon {
  cardId: string;
  attack: number;
  durability: number;
  keywords: Keyword[];
}

export interface GlyphInst {
  uid: number;
  cardId: string;
  setTurn: number;
}

/** The Wheel of the Year of a mage who keeps it (Hazel). */
export interface SeasonState {
  current: Season;
  /** Dawns of its keeper until the season turns on its own. */
  turnsLeft: number;
  /** Perennial cards that fainted; they return to hand when Spring begins. */
  buried: string[];
}

export interface PlayerStats {
  played: string[];
  fusions: number;
  infusions: number;
  ascensions: number;
  glyphsFired: number;
  reactions: string[];
  heroPowers: number;
  heroAttacks: number;
}

export interface PlayerState {
  id: PlayerId;
  heroId: string;
  element: Element;
  secondary: Element;
  health: number;
  maxHealth: number;
  armor: number;
  mana: number;
  maxMana: number;
  /** Crystals locked this turn by Overcharge. */
  locked: number;
  /** Crystals that will be locked next turn. */
  lockNext: number;
  deck: CardInst[];
  hand: CardInst[];
  board: Unit[];
  glyphs: GlyphInst[];
  graveyard: string[];
  fatigue: number;
  heroPowerUsed: boolean;
  weapon: Weapon | null;
  /** Null for mages without the Wheel of the Year. */
  season: SeasonState | null;
  /** Hero attacks left this turn (needs a weapon). */
  heroAttacksLeft: number;
  fusionsThisTurn: number;
  /** The Fusion Altar: the last fusable spell cast this turn, waiting for a partner. */
  altar: Altar | null;
  spellsThisTurn: number;
  spellDiscount: number;
  mulliganed: boolean;
  stats: PlayerStats;
}

export interface Altar {
  cardId: string;
  element: Element;
}

export interface GameState {
  turn: number;
  active: PlayerId;
  firstPlayer: PlayerId;
  phase: 'mulligan' | 'main' | 'over';
  winner: PlayerId | 'draw' | null;
  players: [PlayerState, PlayerState];
  rng: number;
  nextUid: number;
  /** Set on views produced by `viewFor`: some cards are HIDDEN. */
  hidden?: PlayerId;
}
