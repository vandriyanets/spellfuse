import type { StateCreator } from 'zustand';
import type { Difficulty } from '../../ai';
import type { Season, SecondaryElement } from '../../content/schema';
import type { GameState, PlayerId, TargetRef } from '../../engine/types';
import type { ArenaSlice } from './arenaSlice';
import type { BattleSlice } from './battleSlice';
import type { DraftSlice } from './draftSlice';
import type { NavigationSlice } from './navigationSlice';
import type { PresentationSlice } from './presentationSlice';
import type { SettingsSlice } from './settingsSlice';

export type Screen = 'menu' | 'quick' | 'battle' | 'arena' | 'library' | 'settings' | 'howto';

export interface Settings {
  language: string;
  aiSpeed: 'slow' | 'normal' | 'fast';
  theme: 'system' | 'light' | 'dark';
  reducedMotion: 'system' | 'on' | 'off';
  /** Size of units on the battle board. */
  boardSize: BoardSize;
  /** Size of the heroes' portraits, weapons and hero powers in battle. */
  heroSize: BoardSize;
  sound: 'on' | 'off';
  /** Volumes, 0..100. */
  volume: number;
  sfxVolume: number;
  uiVolume: number;
  musicVolume: number;
}

export const BOARD_SIZES = ['sm', 'md', 'lg'] as const;
export type BoardSize = (typeof BOARD_SIZES)[number];

export interface DeckChoice {
  heroId: string;
  secondary: SecondaryElement;
  cards: string[];
  name: string;
}

export interface BattleConfig {
  mode: 'quick' | 'arena';
  player: DeckChoice;
  opponent: DeckChoice;
  difficulty: Difficulty;
}

export interface Floater {
  id: number;
  ref: TargetRef;
  text: string;
  kind: 'damage' | 'heal' | 'status' | 'armor';
}

export interface Banner {
  id: number;
  title: string;
  subtitle?: string;
  element?: string;
}

export type EffectKind =
  | 'damage'
  | 'heal'
  | 'armor'
  | 'barrier'
  | 'death'
  | 'summon'
  | 'freeze'
  | 'hush'
  | 'bounce'
  | 'transform'
  | 'buff'
  | 'echo'
  | 'mana'
  | 'draw'
  | 'burn'
  | 'fatigue'
  | 'reaction'
  | 'ascend'
  | 'glyph'
  | 'countered'
  | 'weapon'
  | 'season'
  | 'gameOver';

/** One consequence of an action, for the history popover. */
export interface HistoryEffect {
  id: number;
  kind: EffectKind;
  text: string;
  /** A card to show with the effect (summoned token, sprung glyph, fainted unit…). */
  cardId?: string;
  /** Whose side was affected, for coloring. */
  side?: PlayerId;
  amount?: number;
}

export type EntryKind =
  | 'turn'
  | 'dusk'
  | 'play'
  | 'cast'
  | 'fusion'
  | 'infuse'
  | 'glyphSet'
  | 'power'
  | 'attack'
  | 'equip';

/** One action in the battle history (or a turn start / end-of-turn), with all its effects. */
export interface HistoryEntry {
  id: number;
  /** Engine turn number (both players' turns count). */
  turn: number;
  player: PlayerId;
  kind: EntryKind;
  /** The card(s) played: two for a fusion, the attacker (or hero's weapon) for an attack, none when hidden. */
  cards: string[];
  heroId?: string;
  /** What the action aimed at: the defender of an attack, the unit infused. */
  target?: { label: string; cardId?: string; heroId?: string };
  reaction?: string;
  overcharge?: boolean;
  effects: HistoryEffect[];
}

/** What the table spotlights next: a turn splash, a played card or a new season. */
export interface StageItem {
  id: number;
  type: 'turn' | 'card' | 'season';
  /** For a season item: the action it happened in. */
  entry: HistoryEntry;
  /** For a season item: the season that began (the last one, if the wheel turned several times). */
  season?: Season;
  /** Big stamp across the card (Countered!, Ascended!). */
  stamp?: string;
  ms: number;
}

export interface Battle {
  id: number;
  config: BattleConfig;
  game: GameState;
  history: HistoryEntry[];
  aiThinking: boolean;
  /** The battlefield (content/boards.json id), picked at random for each battle. */
  board: string;
  result?: 'win' | 'loss' | 'draw';
}

export type State = NavigationSlice &
  SettingsSlice &
  BattleSlice &
  DraftSlice &
  PresentationSlice &
  ArenaSlice;

/** A zustand slice creator with access to the whole store. */
export type Slice<T> = StateCreator<State, [], [], T>;
