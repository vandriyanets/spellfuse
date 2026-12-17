import type { Element, Season } from '../../content/schema';
import type { PlayerId, TargetRef } from './state';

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
  | { t: 'equip'; player: PlayerId; cardId: string; fromHand?: boolean }
  | { t: 'heroAttack'; player: PlayerId; target: TargetRef }
  | { t: 'weaponBreak'; player: PlayerId; cardId: string }
  | { t: 'weaponBuff'; player: PlayerId; attack: number; durability: number }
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
  | { t: 'season'; player: PlayerId; season: Season }
  | { t: 'gameOver'; winner: PlayerId | 'draw' };
