import { nextRandom } from '../../src/engine/rng';
import { RATE } from '../sfx-wav';

/** A tiny offline synth for the sounds no pack has: tones, plucks, filtered noise and a reverb. */

export const FULL_TURN = 2 * Math.PI;
/** A tone rings for this many times its longest partial's decay before it is cut. */
const TAIL_DECAYS = 5;
const DEFAULT_ATTACK_SECONDS = 0.003;

/** Pitch reference: A4 = 440 Hz, 12 semitones per octave, A is 9 semitones above C. */
const A4_HZ = 440;
const A4_OCTAVE = 4;
const A_SEMITONE = 9;
const SEMITONES_PER_OCTAVE = 12;
/** Each white key's letter sits at its semitone above C (the dashes are the black keys). */
const KEYBOARD = 'C-D-EF-G-A-B';

export const buffer = (seconds: number): Float32Array => new Float32Array(Math.round(seconds * RATE));
const sampleAt = (seconds: number): number => Math.round(seconds * RATE);

/** Deterministic noise, so the same recipe always renders the same file (the engine's mulberry32). */
export function rng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    const [value, next] = nextRandom(state);
    state = next;
    return value;
  };
}

/** The frequency of a note name such as "C5" or "F#4". */
export function note(name: string): number {
  const match = /^([A-G])(#?)(\d)$/.exec(name);
  const semitone = match?.[1] ? KEYBOARD.indexOf(match[1]) : -1;
  if (!match || semitone < 0) {
    throw new Error(`Bad note: ${name}`);
  }
  const semis = semitone + (match[2] ? 1 : 0);
  return A4_HZ * 2 ** ((semis - A_SEMITONE) / SEMITONES_PER_OCTAVE + Number(match[3]) - A4_OCTAVE);
}

/** One partial of an additive tone: its frequency ratio, level and decay time. */
export interface Partial {
  ratio: number;
  level: number;
  decay: number;
}

/** Adds `value(sampleIndex, count)` to `count` samples of `out` from `start` seconds. */
export function mix(
  out: Float32Array,
  start: number,
  seconds: number,
  value: (index: number, count: number) => number,
) {
  const first = sampleAt(start);
  const count = Math.min(out.length - first, sampleAt(seconds));
  for (let index = 0; index < count; index++) {
    out[first + index] = (out[first + index] ?? 0) + value(index, count);
  }
}

export interface ToneVoice {
  start: number;
  freq: number;
  amp: number;
  partials: Partial[];
  attack?: number;
}

/** An additive tone: each partial rings and decays on its own (bells, kalimbas, chimes). */
export function tone(
  out: Float32Array,
  { start, freq, amp, partials, attack = DEFAULT_ATTACK_SECONDS }: ToneVoice,
) {
  const longest = Math.max(...partials.map((partial) => partial.decay));
  mix(out, start, longest * TAIL_DECAYS, (index) => {
    const time = index / RATE;
    const envelope = Math.min(1, time / attack);
    let value = 0;
    for (const { ratio, level, decay } of partials) {
      value += level * Math.exp(-time / decay) * Math.sin(FULL_TURN * freq * ratio * time);
    }
    return amp * envelope * value;
  });
}
