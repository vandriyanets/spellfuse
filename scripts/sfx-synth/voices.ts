import { RATE } from '../sfx-wav';
import { FULL_TURN, mix } from './dsp';

/** Held, plucked, gliding and noisy voices for the synth (tones with partials are in dsp.ts). */

/** A pad fades out over its last 45%, with a slight chorus (0.3% pitch wobble at 0.4 Hz) on 5 harmonics. */
const PAD = { releaseShare: 0.45, wobbleDepth: 0.003, wobbleHz: 0.4, harmonics: 5 } as const;
/** A plucked string rings at most this long; each pass averages two neighbouring samples. */
const PLUCK = { seconds: 4, average: 0.5 } as const;
/** A glide's vibrato rate. */
const VIBRATO_HZ = 38;
/** The noise filter stays stable while its centre is under a sixth of the sample rate. */
const MAX_CENTER_SHARE = 6;

export interface PadVoice {
  start: number;
  duration: number;
  freq: number;
  amp: number;
  swell: number;
}

/** A held chord tone with a slow swell and release (warm pads). */
export function pad(out: Float32Array, { start, duration, freq, amp, swell }: PadVoice) {
  mix(out, start, duration, (index) => {
    const time = index / RATE;
    const envelope =
      Math.min(1, time / swell) * Math.min(1, (duration - time) / (duration * PAD.releaseShare));
    const wobble = 1 + PAD.wobbleDepth * Math.sin(FULL_TURN * PAD.wobbleHz * time);
    let value = 0;
    for (let harmonic = 1; harmonic <= PAD.harmonics; harmonic++) {
      value += Math.sin(FULL_TURN * freq * wobble * harmonic * time) / (harmonic * harmonic);
    }
    return amp * envelope * value;
  });
}

export interface PluckVoice {
  start: number;
  freq: number;
  amp: number;
  /** How much of its energy the string keeps on each pass (just under 1). */
  decay: number;
  rand: () => number;
}

/** Karplus-Strong plucked string: soft harp notes. */
export function pluck(out: Float32Array, { start, freq, amp, decay, rand }: PluckVoice) {
  const length = Math.max(2, Math.round(RATE / freq));
  const ring = Float32Array.from({ length }, () => rand() * 2 - 1);
  mix(out, start, PLUCK.seconds, (index) => {
    const position = index % length;
    const value = ring[position] ?? 0;
    ring[position] = decay * PLUCK.average * (value + (ring[(position + 1) % length] ?? 0));
    return amp * value;
  });
}

export interface GlideVoice {
  start: number;
  duration: number;
  from: number;
  to: number;
  amp: number;
  vibrato?: number;
}

/** A sine whose pitch glides (bird chirps, sparkles). */
export function glide(out: Float32Array, { start, duration, from, to, amp, vibrato = 0 }: GlideVoice) {
  let phase = 0;
  mix(out, start, duration, (index, count) => {
    const progress = index / count;
    const wobble = vibrato * Math.sin(FULL_TURN * VIBRATO_HZ * (index / RATE));
    const freq = from + (to - from) * Math.sin((progress * Math.PI) / 2) + wobble;
    phase += (FULL_TURN * freq) / RATE;
    return amp * Math.sin(Math.PI * progress) ** 2 * Math.sin(phase);
  });
}

export interface WindVoice {
  start: number;
  duration: number;
  /** Band centre (Hz) over the sound's progress 0..1. */
  center: (progress: number) => number;
  /** Level over the sound's progress 0..1. */
  level: (progress: number) => number;
  resonance: number;
  rand: () => number;
}

/**
 * Band-passed noise whose center (Hz) and level follow curves over 0..1 of its length: wind, rustle, breath.
 * A state-variable filter, retuned every sample.
 */
export function wind(out: Float32Array, { start, duration, center, level, resonance, rand }: WindVoice) {
  let low = 0;
  let band = 0;
  mix(out, start, duration, (index, count) => {
    const progress = index / count;
    const tuning = 2 * Math.sin((Math.PI * Math.min(center(progress), RATE / MAX_CENTER_SHARE)) / RATE);
    const high = rand() * 2 - 1 - low - band / resonance;
    band += tuning * high;
    low += tuning * band;
    return level(progress) * band;
  });
}
