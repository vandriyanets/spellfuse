/** Shared by `pnpm sfx:import` and `pnpm sfx:synth`: mono 44.1 kHz samples → evened-out WAV bytes. */

export const RATE = 44100;
const TARGET_RMS = 0.12; // about -18 dBFS over the audible part
const PEAK = 0.89; // -1 dBFS

/** Silence trimmed, length capped with a short fade, loudness evened out. */
export function shape(d: Float32Array, maxSec?: number) {
  let start = d.findIndex((v) => Math.abs(v) > 0.004);
  if (start < 0) start = 0;
  let end = d.length - 1;
  while (end > start && Math.abs(d[end]!) < 0.002) end--;
  start = Math.max(0, start - Math.round(RATE * 0.004));
  end = Math.min(d.length, end + Math.round(RATE * 0.02));
  if (maxSec) end = Math.min(end, start + Math.round(maxSec * RATE));
  const out = d.slice(start, end);
  const fade = Math.min(out.length, Math.round(RATE * 0.06));
  if (maxSec) for (let i = 0; i < fade; i++) out[out.length - 1 - i]! *= i / fade;
  let peak = 0;
  let sum = 0;
  for (const v of out) {
    peak = Math.max(peak, Math.abs(v));
    sum += v * v;
  }
  const rms = Math.sqrt(sum / Math.max(1, out.length));
  const gain = Math.min(TARGET_RMS / Math.max(rms, 1e-4), PEAK / Math.max(peak, 1e-4));
  for (let i = 0; i < out.length; i++) out[i]! *= gain;
  return out;
}

/** 16-bit mono PCM WAV. */
export function wav(d: Float32Array): Buffer {
  const b = Buffer.alloc(44 + d.length * 2);
  b.write('RIFF', 0);
  b.writeUInt32LE(36 + d.length * 2, 4);
  b.write('WAVEfmt ', 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(RATE, 24);
  b.writeUInt32LE(RATE * 2, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write('data', 36);
  b.writeUInt32LE(d.length * 2, 40);
  d.forEach((v, i) => {
    b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), 44 + i * 2);
  });
  return b;
}
