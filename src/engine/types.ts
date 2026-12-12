import type { Effect, Element, Keyword } from '../content/schema';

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

export interface SpellPlay {
  uid: number;
  target?: TargetRef;
  overcharge?: boolean;
}

export type Action =
  | { type: 'mulligan'; player: PlayerId; replace: number[] }
  | { type: 'playUnit'; uid: number; slot?: number; target?: TargetRef }
  | ({ type: 'castSpell' } & SpellPlay)
  | { type: 'fuse'; a: SpellPlay; b: SpellPlay; reactionTarget?: TargetRef; prism?: string }
  | { type: 'infuse'; uid: number; unit: number; reactionTarget?: TargetRef; prism?: string }
  | { type: 'setGlyph'; uid: number }
  | { type: 'heroPower'; target?: TargetRef }
  | { type: 'attack'; attacker: number; target: TargetRef }
  | { type: 'endTurn' }
  | { type: 'concede'; player: PlayerId };

export type GameEvent =
  | { t: 'turn'; player: PlayerId; turn: number }
  | { t: 'draw'; player: PlayerId; cardId: string }
  | { t: 'burn'; player: PlayerId; cardId: string }
  | { t: 'fatigue'; player: PlayerId; amount: number }
  | { t: 'play'; player: PlayerId; cardId: string; uid: number }
  | { t: 'cast'; player: PlayerId; cardId: string; overcharge: boolean }
  | { t: 'fusion'; player: PlayerId; a: string; b: string; reaction: string }
  | { t: 'reaction'; player: PlayerId; reaction: string }
  | { t: 'infuse'; player: PlayerId; cardId: string; unit: number; element: Element }
  | { t: 'ascend'; player: PlayerId; unit: number; reaction: string }
  | { t: 'glyphSet'; player: PlayerId }
  | { t: 'glyph'; player: PlayerId; cardId: string }
  | { t: 'countered'; player: PlayerId; cardId: string }
  | { t: 'power'; player: PlayerId; heroId: string }
  | { t: 'attack'; player: PlayerId; attacker: number; target: TargetRef }
  | { t: 'damage'; target: TargetRef; amount: number }
  | { t: 'heal'; target: TargetRef; amount: number }
  | { t: 'armor'; player: PlayerId; amount: number }
  | { t: 'barrier'; unit: number }
  | { t: 'death'; player: PlayerId; unit: number; cardId: string }
  | { t: 'summon'; player: PlayerId; unit: number; cardId: string }
  | { t: 'freeze'; unit: number }
  | { t: 'hush'; unit: number }
  | { t: 'bounce'; player: PlayerId; unit: number; cardId: string }
  | { t: 'transform'; unit: number; cardId: string }
  | { t: 'buff'; unit: number; attack: number; health: number }
  | { t: 'echo'; player: PlayerId; cardId: string }
  | { t: 'mana'; player: PlayerId; amount: number }
  | { t: 'mulligan'; player: PlayerId; count: number }
  | { t: 'gameOver'; winner: PlayerId | 'draw' };

export interface PlayerConfig {
  heroId: string;
  secondary: Element;
  deck: string[];
}

export interface GameConfig {
  players: [PlayerConfig, PlayerConfig];
  seed: number;
  firstPlayer?: PlayerId;
}

export interface ApplyResult {
  state: GameState;
  events: GameEvent[];
  error?: string;
}
