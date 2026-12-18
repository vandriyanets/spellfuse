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
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { CUE_IDS, cueFile, isCueId } from '../src/audio/cues';
import { encodeAac } from './lib/aac';
import { flagList, positional } from './lib/args';
import { CHROME_PATH } from './lib/chrome';
import { SFX_SOURCES } from './sfx-sources';
import { RATE, shape, wav } from './sfx-wav';

const OUT = 'public/sfx';
const ID_COLUMN = 16;

const packs = positional(0);
if (!packs || packs.startsWith('--')) {
  throw new Error('Usage: pnpm sfx:import <folder with the Kenney packs>');
}
const only = flagList('only')?.filter(isCueId) ?? CUE_IDS.filter((id) => id in SFX_SOURCES);

const browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true });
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
    const source = Object.entries(SFX_SOURCES).find(([sourceId]) => sourceId === id)?.[1];
    if (!source) {
      throw new Error(`Not a sound from the packs: ${id} (synthesized ones: pnpm sfx:synth)`);
    }
    for (const file of readdirSync(OUT)) {
      if (file.startsWith(`${id}-`)) {
        rmSync(join(OUT, file));
      }
    }
    for (const [variant, file] of source.files.entries()) {
      const encoded = readFileSync(join(packs, file)).toString('base64');
      // The page script added above defines `decodeMono`; TypeScript can't see it on `window`.
      const raw = await page.evaluate(
        ([base64, rate]) =>
          (window as unknown as { decodeMono: (data: string, rate: number) => Promise<string> }).decodeMono(
            base64,
            rate,
          ),
        [encoded, RATE] as const,
      );
      const bytes = Buffer.from(raw, 'base64');
      const mono = new Float32Array(
        bytes.buffer,
        bytes.byteOffset,
        bytes.byteLength / Float32Array.BYTES_PER_ELEMENT,
      );
      writeFileSync(tmp, wav(shape(mono, source.maxSec)));
      encodeAac(tmp, join('public', cueFile(id, variant)));
      made++;
    }
    console.log(`${id.padEnd(ID_COLUMN)} ${source.files.length} file(s)`);
  }
} finally {
  rmSync(tmp, { force: true });
  await browser.close();
}
console.log(`\nWrote ${made} files to ${OUT}/.`);
