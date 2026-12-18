import type { Element } from '../content/schema';

/** Which volume slider a sound follows. */
export type Bus = 'sfx' | 'ui';

export interface CueDef {
  bus: Bus;
  /** Number of recorded variants: public/sfx/<id>-1.m4a … <id>-N.m4a, one picked at random. */
  variants: number;
  /** Mix level, 0..1. */
  volume: number;
  /** Random pitch spread (±) so repeats don't sound mechanical. */
  jitter?: number;
  /** Base playback rate. */
  rate?: number;
  /** Ignore a repeat that comes sooner than this. */
  cooldownMs?: number;
  /** Most copies playing at once. */
  maxVoices?: number;
  /** Tint the sound with the element of the card that caused it. */
  tinted?: boolean;
}

type CueSettings = Omit<CueDef, 'bus'>;

/** Interface sounds: a little pitch spread, at most two at once. */
export const UI_DEFAULTS = { jitter: 0.03, maxVoices: 2 } as const;
/** Game sounds: a bit more pitch spread, at most three at once. */
export const FX_DEFAULTS = { jitter: 0.05, maxVoices: 3 } as const;
/** One copy at a time, always at the same pitch (fanfares, turn and season chimes). */
const SOLO = { maxVoices: 1, jitter: 0 } as const;

const ui = (settings: CueSettings): CueDef => ({ bus: 'ui', ...UI_DEFAULTS, ...settings });
const fx = (settings: CueSettings): CueDef => ({ bus: 'sfx', ...FX_DEFAULTS, ...settings });

/** Every sound in the game. Sources (Kenney CC0 packs) are listed in scripts/sfx-sources.ts. */
export const CUES = {
  // Interface
  'ui.click': ui({ variants: 3, volume: 0.45, cooldownMs: 40 }),
  'ui.hover': ui({ variants: 2, volume: 0.22, cooldownMs: 60 }),
  'ui.back': ui({ variants: 2, volume: 0.45 }),
  'ui.toggle': ui({ variants: 2, volume: 0.45 }),
  'ui.page': ui({ variants: 2, volume: 0.4, cooldownMs: 150 }),
  'ui.pick': ui({ variants: 1, volume: 0.5 }),
  'ui.error': ui({ variants: 2, volume: 0.45, cooldownMs: 200 }),
  // Cards
  'card.draw': fx({ variants: 3, volume: 0.42, cooldownMs: 70 }),
  'card.select': fx({ variants: 2, volume: 0.38, cooldownMs: 50 }),
  'card.play': fx({ variants: 4, volume: 0.65 }),
  'card.shuffle': fx({ variants: 1, volume: 0.45, maxVoices: 1 }),
  'card.burn': fx({ variants: 1, volume: 0.42, rate: 0.85 }),
  'glyph.set': fx({ variants: 1, volume: 0.45 }),
  'glyph.trigger': fx({ variants: 1, volume: 0.6 }),
  // Magic
  'spell.cast': fx({ variants: 1, volume: 0.42, tinted: true }),
  fusion: fx({ variants: 1, volume: 0.5, ...SOLO }),
  reaction: fx({ variants: 1, volume: 0.55, tinted: true }),
  infuse: fx({ variants: 2, volume: 0.55, tinted: true }),
  ascend: fx({ variants: 1, volume: 0.55, ...SOLO }),
  countered: fx({ variants: 1, volume: 0.55 }),
  power: fx({ variants: 1, volume: 0.48, tinted: true }),
  summon: fx({ variants: 2, volume: 0.48 }),
  buff: fx({ variants: 1, volume: 0.38, cooldownMs: 80 }),
  heal: fx({ variants: 1, volume: 0.38, cooldownMs: 80 }),
  armor: fx({ variants: 2, volume: 0.5 }),
  barrier: fx({ variants: 1, volume: 0.55 }),
  freeze: fx({ variants: 1, volume: 0.45 }),
  hush: fx({ variants: 1, volume: 0.45 }),
  transform: fx({ variants: 1, volume: 0.45 }),
  bounce: fx({ variants: 1, volume: 0.45 }),
  echo: fx({ variants: 1, volume: 0.38 }),
  mana: fx({ variants: 2, volume: 0.4 }),
  // Combat
  attack: fx({ variants: 2, volume: 0.5 }),
  swing: fx({ variants: 2, volume: 0.5 }),
  hit: fx({ variants: 3, volume: 0.58, cooldownMs: 40 }),
  'hit.hero': fx({ variants: 1, volume: 0.62 }),
  faint: fx({ variants: 1, volume: 0.55, cooldownMs: 60 }),
  equip: fx({ variants: 2, volume: 0.58 }),
  'weapon.break': fx({ variants: 1, volume: 0.55 }),
  'weapon.buff': fx({ variants: 1, volume: 0.45 }),
  fatigue: fx({ variants: 1, volume: 0.5 }),
  // The Wheel of the Year (synthesized: scripts/sfx-synth/seasons.ts)
  'season.spring': fx({ variants: 1, volume: 0.5, ...SOLO }),
  'season.summer': fx({ variants: 1, volume: 0.5, ...SOLO }),
  'season.autumn': fx({ variants: 1, volume: 0.5, ...SOLO }),
  'season.winter': fx({ variants: 1, volume: 0.5, ...SOLO }),
  // Turns and results
  'turn.mine': fx({ variants: 1, volume: 0.5, ...SOLO }),
  'turn.theirs': fx({ variants: 1, volume: 0.32, ...SOLO }),
  win: fx({ variants: 1, volume: 0.6, ...SOLO }),
  lose: fx({ variants: 1, volume: 0.55, ...SOLO }),
  tie: fx({ variants: 1, volume: 0.55, ...SOLO }),
} satisfies Record<string, CueDef>;

export type CueId = keyof typeof CUES;
const CUE_ID_SET: ReadonlySet<string> = new Set(Object.keys(CUES));
export const isCueId = (value: string): value is CueId => CUE_ID_SET.has(value);
export const CUE_IDS = Object.keys(CUES).filter(isCueId);

/** How each element colors a tinted sound: pitch, and a low-pass filter for the softer ones. */
export const ELEMENT_TINT: Record<Element, { rate: number; lowpass?: number }> = {
  fire: { rate: 0.95 },
  water: { rate: 0.85, lowpass: 2600 },
  earth: { rate: 0.72, lowpass: 1800 },
  air: { rate: 1.25 },
  arcane: { rate: 1.1 },
  nature: { rate: 1.03, lowpass: 5000 },
  silk: { rate: 0.8, lowpass: 2200 },
  harvest: { rate: 0.9, lowpass: 3400 },
};

export const cueFile = (id: CueId, variant: number) => `sfx/${id}-${variant + 1}.m4a`;
