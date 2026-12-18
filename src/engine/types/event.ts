import type { Element, Season } from '../../content/schema';
import type { PlayerId, TargetRef } from './state';

export type GameEvent =
  | { type: 'turn'; player: PlayerId; turn: number }
  | { type: 'draw'; player: PlayerId; cardId: string }
  | { type: 'burn'; player: PlayerId; cardId: string }
  | { type: 'fatigue'; player: PlayerId; amount: number }
  | { type: 'play'; player: PlayerId; cardId: string; uid: number }
  | { type: 'cast'; player: PlayerId; cardId: string; overcharge: boolean }
  | { type: 'fusion'; player: PlayerId; first: string; second: string; reaction: string }
  | { type: 'reaction'; player: PlayerId; reaction: string }
  | { type: 'infuse'; player: PlayerId; cardId: string; unit: number; element: Element }
  | { type: 'ascend'; player: PlayerId; unit: number; reaction: string }
  | { type: 'glyphSet'; player: PlayerId }
  | { type: 'glyph'; player: PlayerId; cardId: string }
  | { type: 'countered'; player: PlayerId; cardId: string }
  | { type: 'power'; player: PlayerId; heroId: string }
  | { type: 'attack'; player: PlayerId; attacker: number; target: TargetRef }
  | { type: 'equip'; player: PlayerId; cardId: string; fromHand?: boolean }
  | { type: 'heroAttack'; player: PlayerId; target: TargetRef }
  | { type: 'weaponBreak'; player: PlayerId; cardId: string }
  | { type: 'weaponBuff'; player: PlayerId; attack: number; durability: number }
  | { type: 'damage'; target: TargetRef; amount: number }
  | { type: 'heal'; target: TargetRef; amount: number }
  | { type: 'armor'; player: PlayerId; amount: number }
  | { type: 'barrier'; unit: number }
  | { type: 'death'; player: PlayerId; unit: number; cardId: string }
  | { type: 'summon'; player: PlayerId; unit: number; cardId: string }
  | { type: 'freeze'; unit: number }
  | { type: 'hush'; unit: number }
  | { type: 'bounce'; player: PlayerId; unit: number; cardId: string }
  | { type: 'transform'; unit: number; cardId: string }
  | { type: 'buff'; unit: number; attack: number; health: number }
  | { type: 'echo'; player: PlayerId; cardId: string }
  | { type: 'mana'; player: PlayerId; amount: number }
  | { type: 'mulligan'; player: PlayerId; count: number }
  | { type: 'season'; player: PlayerId; season: Season }
  | { type: 'gameOver'; winner: PlayerId | 'draw' };
