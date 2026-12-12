import type { StateCreator } from 'zustand';
import type { Difficulty } from '../../ai';
import type { CoreElement } from '../../content/schema';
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
}

export interface DeckChoice {
  heroId: string;
  secondary: CoreElement;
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

export interface LogEntry {
  id: number;
  text: string;
  player?: PlayerId;
}

export interface Battle {
  id: number;
  config: BattleConfig;
  game: GameState;
  log: LogEntry[];
  aiThinking: boolean;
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
