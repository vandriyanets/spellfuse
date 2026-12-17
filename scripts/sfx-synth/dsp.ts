import { RATE } from '../sfx-wav';

/** A tiny offline synth for the sounds no pack has: tones, plucks, filtered noise and a reverb. */

export const buffer = (sec: number) => new Float32Array(Math.round(sec * RATE));
const at = (sec: number) => Math.round(sec * RATE);

/** Deterministic noise, so the same recipe always renders the same file. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const note = (name: string) => {
  const m = /^([A-G])(#?)(\d)$/.exec(name);
  if (!m) throw new Error(`Bad note: ${name}`);
  const semis = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1] as 'C'] + (m[2] ? 1 : 0);
  return 440 * 2 ** ((semis - 9) / 12 + Number(m[3]) - 4);
};

/** [frequency ratio, level, decay seconds] */
export type Partial = [number, number, number];

/** An additive tone: each partial rings and decays on its own (bells, kalimbas, chimes). */
export function tone(
  out: Float32Array,
  start: number,
  freq: number,
  amp: number,
  partials: Partial[],
  attack = 0.003,
) {
  const s0 = at(start);
  const longest = Math.max(...partials.map((p) => p[2]));
  const n = Math.min(out.length - s0, at(longest * 5));
  for (let i = 0; i < n; i++) {
    const t = i / RATE;
    const env = Math.min(1, t / attack);
    let v = 0;
    for (const [r, lv, dec] of partials) v += lv * Math.exp(-t / dec) * Math.sin(2 * Math.PI * freq * r * t);
    out[s0 + i]! += amp * env * v;
  }
}

/** A held chord tone with a slow swell and release (warm pads). */
export function pad(out: Float32Array, start: number, dur: number, freq: number, amp: number, swell: number) {
  const s0 = at(start);
  const n = Math.min(out.length - s0, at(dur));
  for (let i = 0; i < n; i++) {
    const t = i / RATE;
    const env = Math.min(1, t / swell) * Math.min(1, (dur - t) / (dur * 0.45));
    const det = 1 + 0.003 * Math.sin(2 * Math.PI * 0.4 * t);
    let v = 0;
    for (let h = 1; h <= 5; h++) v += Math.sin(2 * Math.PI * freq * det * h * t) / (h * h);
    out[s0 + i]! += amp * env * v;
  }
}

/** Karplus-Strong plucked string: soft harp notes. */
export function pluck(
  out: Float32Array,
  start: number,
  freq: number,
  amp: number,
  decay: number,
  rand: () => number,
) {
  const len = Math.max(2, Math.round(RATE / freq));
  const ring = Float32Array.from({ length: len }, () => rand() * 2 - 1);
  const s0 = at(start);
  const n = Math.min(out.length - s0, at(4));
  for (let i = 0; i < n; i++) {
    const j = i % len;
    const v = ring[j]!;
    ring[j] = decay * 0.5 * (v + ring[(j + 1) % len]!);
    out[s0 + i]! += amp * v;
  }
}

/** A sine whose pitch glides (bird chirps, sparkles). */
export function glide(
  out: Float32Array,
  start: number,
  dur: number,
  f0: number,
  f1: number,
  amp: number,
  vib = 0,
) {
  const s0 = at(start);
  const n = Math.min(out.length - s0, at(dur));
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const k = i / n;
    const f = f0 + (f1 - f0) * Math.sin((k * Math.PI) / 2) + vib * Math.sin(2 * Math.PI * 38 * (i / RATE));
    ph += (2 * Math.PI * f) / RATE;
    out[s0 + i]! += amp * Math.sin(Math.PI * k) ** 2 * Math.sin(ph);
  }
}

/**
 * Band-passed noise whose center (Hz) and level follow curves over 0..1 of its length: wind, rustle, breath.
 * A state-variable filter, retuned every sample.
 */
export function wind(
  out: Float32Array,
  start: number,
  dur: number,
  center: (k: number) => number,
  level: (k: number) => number,
  q: number,
  rand: () => number,
) {
  const s0 = at(start);
  const n = Math.min(out.length - s0, at(dur));
  let low = 0;
  let band = 0;
  for (let i = 0; i < n; i++) {
    const k = i / n;
    const f = 2 * Math.sin((Math.PI * Math.min(center(k), RATE / 6)) / RATE);
    const high = rand() * 2 - 1 - low - band / q;
    band += f * high;
    low += f * band;
    out[s0 + i]! += level(k) * band;
  }
}
