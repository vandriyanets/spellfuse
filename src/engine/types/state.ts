import type { Effect, Element, Keyword } from '../../content/schema';

export type PlayerId = 0 | 1;
export const other = (p: PlayerId): PlayerId => (p === 0 ? 1 : 0);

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
  /** Hero attacks left this turn (needs a weapon). */
  heroAttacksLeft: number;
  fusionsThisTurn: number;
  spellsThisTurn: number;
  spellDiscount: number;
  mulliganed: boolean;
  stats: PlayerStats;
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
