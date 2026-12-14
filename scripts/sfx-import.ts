/**
 * Builds public/sfx/ from the unzipped Kenney audio packs (CC0): decodes each source in Chrome,
 * mixes it to mono, trims silence, evens out the loudness and encodes AAC (.m4a) with macOS `afconvert`.
 *
 *   pnpm sfx:import <folder with the unzipped packs>            # every sound
 *   pnpm sfx:import <folder> --only ui.click,hit                # just these
 *
 * The packs: Interface Sounds, Casino Audio, RPG Audio, Short Jingles (opengameart.org, by Kenney).
 * Which file feeds which sound is listed in scripts/sfx-sources.ts.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { CUE_IDS, type CueId, cueFile } from '../src/audio/cues';
import { SFX_SOURCES } from './sfx-sources';

const RATE = 44100;
const TARGET_RMS = 0.12; // about -18 dBFS over the audible part
const PEAK = 0.89; // -1 dBFS
const OUT = 'public/sfx';

const packs = process.argv[2];
if (!packs || packs.startsWith('--'))
  throw new Error('Usage: pnpm sfx:import <folder with the Kenney packs>');
const onlyArg = process.argv.indexOf('--only');
const only = onlyArg > 0 ? (process.argv[onlyArg + 1]?.split(',') as CueId[]) : CUE_IDS;
const CHROME =
  process.env.CHROME_PATH ??
  (process.platform === 'darwin'
    ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
    : 'google-chrome');

/** Silence trimmed, length capped with a short fade, loudness evened out. */
function shape(d: Float32Array, maxSec?: number) {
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

function wav(d: Float32Array): Buffer {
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

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const page = await browser.newPage();
// Plain JS, so the bundler's helpers never end up inside the page.
await page.addScriptTag({
  content: `window.decodeMono = async (b64, rate) => {
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const buf = await new OfflineAudioContext(1, 1, rate).decodeAudioData(bytes.buffer);
    const mono = new Float32Array(buf.length);
    for (let c = 0; c < buf.numberOfChannels; c++) {
      const ch = buf.getChannelData(c);
      for (let i = 0; i < ch.length; i++) mono[i] += ch[i] / buf.numberOfChannels;
    }
    let s = '';
    const u8 = new Uint8Array(mono.buffer);
    for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000));
    return btoa(s);
  };`,
});

mkdirSync(OUT, { recursive: true });
const tmp = join(OUT, '.tmp.wav');
let made = 0;
try {
  for (const id of only) {
    const src = SFX_SOURCES[id];
    if (!src) throw new Error(`Unknown sound: ${id}`);
    for (const f of readdirSync(OUT)) if (f.startsWith(`${id}-`)) rmSync(join(OUT, f));
    for (const [i, file] of src.files.entries()) {
      const b64 = readFileSync(join(packs, file)).toString('base64');
      const raw = await page.evaluate(
        ([b, r]) =>
          (window as unknown as { decodeMono: (b: string, r: number) => Promise<string> }).decodeMono(b, r),
        [b64, RATE] as const,
      );
      const bytes = Buffer.from(raw, 'base64');
      const mono = new Float32Array(bytes.buffer, bytes.byteOffset, bytes.byteLength / 4);
      writeFileSync(tmp, wav(shape(mono, src.maxSec)));
      execFileSync('afconvert', [
        '-f',
        'm4af',
        '-d',
        'aac',
        '-b',
        '64000',
        tmp,
        join('public', cueFile(id, i)),
      ]);
      made++;
    }
    console.log(`${id.padEnd(16)} ${src.files.length} file(s)`);
  }
} finally {
  rmSync(tmp, { force: true });
  await browser.close();
}
console.log(`\nWrote ${made} files to ${OUT}/.`);
