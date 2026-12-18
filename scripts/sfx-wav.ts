/** Shared by `pnpm sfx:import` and `pnpm sfx:synth`: mono 44.1 kHz samples → evened-out WAV bytes. */

export const RATE = 44100;
const TARGET_RMS = 0.12; // about -18 dBFS over the audible part
const PEAK = 0.89; // -1 dBFS
/** Below these levels a sample counts as silence at the start / at the end. */
const START_THRESHOLD = 0.004;
const END_THRESHOLD = 0.002;
/** Kept around the trimmed sound, so attacks and tails aren't clipped (seconds). */
const LEAD_IN_SECONDS = 0.004;
const TAIL_SECONDS = 0.02;
/** A capped sound fades out over its last 60 ms. */
const CAP_FADE_SECONDS = 0.06;
/** Floor for the RMS and peak, so silence never divides by zero. */
const MIN_LEVEL = 1e-4;

/** First and last audible sample, padded a little. */
function audibleRange(samples: Float32Array): { start: number; end: number } {
  let start = samples.findIndex((value) => Math.abs(value) > START_THRESHOLD);
  if (start < 0) {
    start = 0;
  }
  let end = samples.length - 1;
  while (end > start && Math.abs(samples[end] ?? 0) < END_THRESHOLD) {
    end--;
  }
  return {
    start: Math.max(0, start - Math.round(RATE * LEAD_IN_SECONDS)),
    end: Math.min(samples.length, end + Math.round(RATE * TAIL_SECONDS)),
  };
}

/** Scales the samples so the RMS hits the target without the peak passing the ceiling. */
function evenOut(samples: Float32Array): Float32Array {
  let peak = 0;
  let sum = 0;
  for (const value of samples) {
    peak = Math.max(peak, Math.abs(value));
    sum += value * value;
  }
  const rms = Math.sqrt(sum / Math.max(1, samples.length));
  const gain = Math.min(TARGET_RMS / Math.max(rms, MIN_LEVEL), PEAK / Math.max(peak, MIN_LEVEL));
  for (let index = 0; index < samples.length; index++) {
    samples[index] = (samples[index] ?? 0) * gain;
  }
  return samples;
}

/** Silence trimmed, length capped with a short fade, loudness evened out. */
export function shape(samples: Float32Array, maxSeconds?: number): Float32Array {
  const { start, end: audibleEnd } = audibleRange(samples);
  const end = maxSeconds ? Math.min(audibleEnd, start + Math.round(maxSeconds * RATE)) : audibleEnd;
  const trimmed = samples.slice(start, end);
  if (maxSeconds) {
    const fade = Math.min(trimmed.length, Math.round(RATE * CAP_FADE_SECONDS));
    for (let index = 0; index < fade; index++) {
      const position = trimmed.length - 1 - index;
      trimmed[position] = (trimmed[position] ?? 0) * (index / fade);
    }
  }
  return evenOut(trimmed);
}

/** The canonical 44-byte WAV header for 16-bit mono PCM. */
const WAV = {
  headerBytes: 44,
  /** RIFF size counts everything after its own 8-byte header. */
  riffHeaderBytes: 8,
  formatChunkBytes: 16,
  pcmFormat: 1,
  channels: 1,
  bitsPerSample: 16,
  bytesPerSample: 2,
  /** 16-bit samples range ±32767. */
  maxSample: 32767,
} as const;

/** Byte offsets of the header fields. */
const OFFSET = {
  riff: 0,
  riffSize: 4,
  wave: 8,
  formatSize: 16,
  format: 20,
  channels: 22,
  sampleRate: 24,
  byteRate: 28,
  blockAlign: 32,
  bitsPerSample: 34,
  data: 36,
  dataSize: 40,
} as const;

/** 16-bit mono PCM WAV. */
export function wav(samples: Float32Array): Buffer {
  const dataBytes = samples.length * WAV.bytesPerSample;
  const bytes = Buffer.alloc(WAV.headerBytes + dataBytes);
  bytes.write('RIFF', OFFSET.riff);
  bytes.writeUInt32LE(WAV.headerBytes - WAV.riffHeaderBytes + dataBytes, OFFSET.riffSize);
  bytes.write('WAVEfmt ', OFFSET.wave);
  bytes.writeUInt32LE(WAV.formatChunkBytes, OFFSET.formatSize);
  bytes.writeUInt16LE(WAV.pcmFormat, OFFSET.format);
  bytes.writeUInt16LE(WAV.channels, OFFSET.channels);
  bytes.writeUInt32LE(RATE, OFFSET.sampleRate);
  bytes.writeUInt32LE(RATE * WAV.bytesPerSample, OFFSET.byteRate);
  bytes.writeUInt16LE(WAV.bytesPerSample, OFFSET.blockAlign);
  bytes.writeUInt16LE(WAV.bitsPerSample, OFFSET.bitsPerSample);
  bytes.write('data', OFFSET.data);
  bytes.writeUInt32LE(dataBytes, OFFSET.dataSize);
  samples.forEach((value, index) => {
    const clipped = Math.max(-1, Math.min(1, value));
    bytes.writeInt16LE(Math.round(clipped * WAV.maxSample), WAV.headerBytes + index * WAV.bytesPerSample);
  });
  return bytes;
}
