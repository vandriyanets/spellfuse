import { buffer, note, type Partial, rng, tone } from './dsp';
import { fadeOut, reverb } from './room';
import { wind } from './voices';

/** Shared parts of the season sounds: the instruments (partials), the dial's ratchet and an arpeggio helper. */

export const KALIMBA: Partial[] = [
  { ratio: 1, level: 1, decay: 0.55 },
  { ratio: 2, level: 0.12, decay: 0.18 },
  { ratio: 4.2, level: 0.18, decay: 0.04 },
];
export const BELL: Partial[] = [
  { ratio: 1, level: 1, decay: 1.1 },
  { ratio: 2, level: 0.35, decay: 0.55 },
  { ratio: 2.76, level: 0.3, decay: 0.35 },
  { ratio: 5.4, level: 0.15, decay: 0.12 },
  { ratio: 8.93, level: 0.08, decay: 0.06 },
];
export const GLINT: Partial[] = [
  { ratio: 1, level: 1, decay: 0.9 },
  { ratio: 2, level: 0.2, decay: 0.4 },
  { ratio: 3, level: 0.08, decay: 0.2 },
];
const KNOCK: Partial[] = [
  { ratio: 1, level: 1, decay: 0.014 },
  { ratio: 2.4, level: 0.5, decay: 0.007 },
];

/** The dial: five knocks, each a little softer and further apart than the last, with a scrape of wood. */
const RATCHET = {
  clicks: 5,
  pitchHz: 820,
  pitchSpreadHz: 60,
  firstAmp: 0.22,
  ampDropPerClick: 0.025,
  attack: 0.001,
  firstGap: 0.045,
  gapGrowth: 0.02,
  scrape: { duration: 0.012, centerHz: 2400, level: 0.35, resonance: 2 },
} as const;

/** The wooden dial turning a quarter: five clicks, slowing down as it settles under the notch. */
function ratchet(out: Float32Array, rand: () => number): void {
  const { scrape } = RATCHET;
  let start = 0;
  for (let click = 0; click < RATCHET.clicks; click++) {
    const freq = RATCHET.pitchHz + rand() * RATCHET.pitchSpreadHz;
    const amp = RATCHET.firstAmp - click * RATCHET.ampDropPerClick;
    tone(out, { start, freq, amp, partials: KNOCK, attack: RATCHET.attack });
    wind(out, {
      start,
      duration: scrape.duration,
      center: () => scrape.centerHz,
      level: () => scrape.level,
      resonance: scrape.resonance,
      rand,
    });
    start += RATCHET.firstGap + click * RATCHET.gapGrowth;
  }
}

export interface Arpeggio {
  notes: string[];
  start: number;
  /** Seconds between notes. */
  step: number;
}

/** Plays `notes` one after another, `step` seconds apart, from `start`. */
export function arpeggio(
  { notes, start, step }: Arpeggio,
  play: (start: number, freq: number) => void,
): void {
  for (const [index, name] of notes.entries()) {
    play(start + index * step, note(name));
  }
}

/** A sound's frame: its length, its own noise seed, and the room it rings in. */
export interface SoundFrame {
  seconds: number;
  seed: number;
  wet: number;
  roomSize?: number;
  fadeSeconds: number;
}

/** A season sound: the dial, then the season's motif, in its room, faded out cleanly. */
export function seasonSound(
  frame: SoundFrame,
  motif: (out: Float32Array, rand: () => number) => void,
): Float32Array {
  const out = buffer(frame.seconds);
  const rand = rng(frame.seed);
  ratchet(out, rand);
  motif(out, rand);
  return fadeOut(reverb(out, { wet: frame.wet, size: frame.roomSize }), frame.fadeSeconds);
}

/** A random value `from + rand() × spread` (kept in this exact form so renders never change). */
export interface Spread {
  from: number;
  spread: number;
}

export const spreadValue = ({ from, spread }: Spread, rand: () => number): number => from + rand() * spread;
