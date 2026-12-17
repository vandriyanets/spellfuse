/**
 * Renders the sounds no Kenney pack has (the Wheel of the Year turning) from the recipes in
 * scripts/sfx-synth/, evens out their loudness like `pnpm sfx:import` does and encodes AAC (.m4a).
 *
 *   pnpm sfx:synth                 # every synthesized sound
 *   pnpm sfx:synth --wav <dir>     # also keep the WAVs there, to listen to or inspect
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { cueFile } from '../src/audio/cues';
import { SYNTH_SOURCES } from './sfx-sources';
import { shape, wav } from './sfx-wav';

const wavArg = process.argv.indexOf('--wav');
const keep = wavArg > 0 ? process.argv[wavArg + 1] : undefined;
if (keep) mkdirSync(keep, { recursive: true });
const tmp = join('public/sfx', '.synth.wav');
try {
  for (const [id, render] of Object.entries(SYNTH_SOURCES) as [
    keyof typeof SYNTH_SOURCES,
    () => Float32Array,
  ][]) {
    const bytes = wav(shape(render()));
    writeFileSync(tmp, bytes);
    if (keep) writeFileSync(join(keep, `${id}.wav`), bytes);
    execFileSync('afconvert', [
      '-f',
      'm4af',
      '-d',
      'aac',
      '-b',
      '64000',
      tmp,
      join('public', cueFile(id, 0)),
    ]);
    console.log(`${id.padEnd(16)} ${(bytes.length / 2 / 44100).toFixed(2)} s`);
  }
} finally {
  rmSync(tmp, { force: true });
}
