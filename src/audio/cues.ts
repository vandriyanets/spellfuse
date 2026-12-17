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

const ui = (variants: number, volume: number, extra: Partial<CueDef> = {}): CueDef => ({
  bus: 'ui',
  variants,
  volume,
  jitter: 0.03,
  maxVoices: 2,
  ...extra,
});
const fx = (variants: number, volume: number, extra: Partial<CueDef> = {}): CueDef => ({
  bus: 'sfx',
  variants,
  volume,
  jitter: 0.05,
  maxVoices: 3,
  ...extra,
});

/** Every sound in the game. Sources (Kenney CC0 packs) are listed in scripts/sfx-sources.ts. */
export const CUES = {
  // Interface
  'ui.click': ui(3, 0.45, { cooldownMs: 40 }),
  'ui.hover': ui(2, 0.22, { cooldownMs: 60 }),
  'ui.back': ui(2, 0.45),
  'ui.toggle': ui(2, 0.45),
  'ui.page': ui(2, 0.4, { cooldownMs: 150 }),
  'ui.pick': ui(1, 0.5),
  'ui.error': ui(2, 0.45, { cooldownMs: 200 }),
  // Cards
  'card.draw': fx(3, 0.42, { cooldownMs: 70 }),
  'card.select': fx(2, 0.38, { cooldownMs: 50 }),
  'card.play': fx(4, 0.65),
  'card.shuffle': fx(1, 0.45, { maxVoices: 1 }),
  'card.burn': fx(1, 0.42, { rate: 0.85 }),
  'glyph.set': fx(1, 0.45),
  'glyph.trigger': fx(1, 0.6),
  // Magic
  'spell.cast': fx(1, 0.42, { tinted: true }),
  fusion: fx(1, 0.5, { maxVoices: 1, jitter: 0 }),
  reaction: fx(1, 0.55, { tinted: true }),
  infuse: fx(2, 0.55, { tinted: true }),
  ascend: fx(1, 0.55, { maxVoices: 1, jitter: 0 }),
  countered: fx(1, 0.55),
  power: fx(1, 0.48, { tinted: true }),
  summon: fx(2, 0.48),
  buff: fx(1, 0.38, { cooldownMs: 80 }),
  heal: fx(1, 0.38, { cooldownMs: 80 }),
  armor: fx(2, 0.5),
  barrier: fx(1, 0.55),
  freeze: fx(1, 0.45),
  hush: fx(1, 0.45),
  transform: fx(1, 0.45),
  bounce: fx(1, 0.45),
  echo: fx(1, 0.38),
  mana: fx(2, 0.4),
  // Combat
  attack: fx(2, 0.5),
  swing: fx(2, 0.5),
  hit: fx(3, 0.58, { cooldownMs: 40 }),
  'hit.hero': fx(1, 0.62),
  faint: fx(1, 0.55, { cooldownMs: 60 }),
  equip: fx(2, 0.58),
  'weapon.break': fx(1, 0.55),
  'weapon.buff': fx(1, 0.45),
  fatigue: fx(1, 0.5),
  // The Wheel of the Year (synthesized: scripts/sfx-synth/seasons.ts)
  'season.spring': fx(1, 0.5, { maxVoices: 1, jitter: 0 }),
  'season.summer': fx(1, 0.5, { maxVoices: 1, jitter: 0 }),
  'season.autumn': fx(1, 0.5, { maxVoices: 1, jitter: 0 }),
  'season.winter': fx(1, 0.5, { maxVoices: 1, jitter: 0 }),
  // Turns and results
  'turn.mine': fx(1, 0.5, { maxVoices: 1, jitter: 0 }),
  'turn.theirs': fx(1, 0.32, { maxVoices: 1, jitter: 0 }),
  win: fx(1, 0.6, { maxVoices: 1, jitter: 0 }),
  lose: fx(1, 0.55, { maxVoices: 1, jitter: 0 }),
  tie: fx(1, 0.55, { maxVoices: 1, jitter: 0 }),
} satisfies Record<string, CueDef>;

export type CueId = keyof typeof CUES;
export const CUE_IDS = Object.keys(CUES) as CueId[];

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
