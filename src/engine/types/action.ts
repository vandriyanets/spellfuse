import type { Element } from '../../content/schema';
import type { RuleErrorInfo } from '../errors';
import type { GameEvent } from './event';
import type { GameState, PlayerId, TargetRef } from './state';

export interface SpellPlay {
  uid: number;
  target?: TargetRef;
  overcharge?: boolean;
}

export type Action =
  | { type: 'mulligan'; player: PlayerId; replace: number[] }
  | { type: 'playUnit'; uid: number; slot?: number; target?: TargetRef }
  /** fuse: cast as the second half of a fusion with the spell waiting on the Altar. */
  | ({ type: 'castSpell'; fuse?: boolean; reactionTarget?: TargetRef; prism?: string } & SpellPlay)
  | { type: 'fuse'; first: SpellPlay; second: SpellPlay; reactionTarget?: TargetRef; prism?: string }
  | { type: 'infuse'; uid: number; unit: number; reactionTarget?: TargetRef; prism?: string }
  | { type: 'setGlyph'; uid: number }
  | { type: 'equip'; uid: number; target?: TargetRef }
  | { type: 'heroPower'; target?: TargetRef }
  | { type: 'attack'; attacker: number; target: TargetRef }
  | { type: 'heroAttack'; target: TargetRef }
  | { type: 'endTurn' }
  | { type: 'concede'; player: PlayerId };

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
  error?: RuleErrorInfo;
}
