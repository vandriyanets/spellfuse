import { RATE } from '../sfx-wav';

/** What happens after the notes: the room they ring in, and a clean ending. */

/** Freeverb's tuned delay lengths (samples at 44.1 kHz): six damped combs into three all-passes. */
const COMB_LENGTHS = { first: 1557, second: 1617, third: 1491, fourth: 1422, fifth: 1277, sixth: 1356 };
const ALL_PASS_LENGTHS = { first: 556, second: 441, third: 341 };
/** Each comb's low-pass mixes 70% new sample with 30% memory (damping) and feeds back 82%. */
const COMB = { damping: 0.7, memory: 0.3, feedback: 0.82 } as const;
const ALL_PASS_GAIN = 0.5;

interface Room {
  /** How much of the room is mixed in (0..1). */
  wet: number;
  /** Stretches the tail; 1 is a small room. */
  size?: number;
}

interface Delay {
  samples: Float32Array;
  position: number;
  lowPass: number;
}

const delayLine = (length: number): Delay => ({ samples: new Float32Array(length), position: 0, lowPass: 0 });

function combsOut(combs: Delay[], input: number): number {
  let output = 0;
  for (const comb of combs) {
    const delayed = comb.samples[comb.position] ?? 0;
    comb.lowPass = delayed * COMB.damping + comb.lowPass * COMB.memory;
    comb.samples[comb.position] = input + comb.lowPass * COMB.feedback;
    comb.position = (comb.position + 1) % comb.samples.length;
    output += delayed / combs.length;
  }
  return output;
}

function allPassesOut(allPasses: Delay[], input: number): number {
  let output = input;
  for (const allPass of allPasses) {
    const delayed = allPass.samples[allPass.position] ?? 0;
    const written = output + ALL_PASS_GAIN * delayed;
    allPass.samples[allPass.position] = written;
    allPass.position = (allPass.position + 1) % allPass.samples.length;
    output = delayed - ALL_PASS_GAIN * written;
  }
  return output;
}

/** A small Freeverb-style room: damped combs into all-passes, mixed in at `wet`. `size` stretches the tail. */
export function reverb(samples: Float32Array, { wet, size = 1 }: Room): Float32Array {
  const combs = Object.values(COMB_LENGTHS).map((length) => delayLine(Math.round(length * size)));
  const allPasses = Object.values(ALL_PASS_LENGTHS).map(delayLine);
  for (let index = 0; index < samples.length; index++) {
    const dry = samples[index] ?? 0;
    samples[index] = dry + wet * allPassesOut(allPasses, combsOut(combs, dry));
  }
  return samples;
}

/** Fades the last `seconds` out smoothly, so a reverb tail never stops with a click. */
export function fadeOut(samples: Float32Array, seconds: number): Float32Array {
  const count = Math.min(samples.length, Math.round(seconds * RATE));
  for (let index = 0; index < count; index++) {
    const position = samples.length - count + index;
    samples[position] = (samples[position] ?? 0) * Math.cos(((index / count) * Math.PI) / 2) ** 2;
  }
  return samples;
}
