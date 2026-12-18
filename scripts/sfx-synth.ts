/**
 * Renders the sounds no Kenney pack has (the Wheel of the Year turning) from the recipes in
 * scripts/sfx-synth/, evens out their loudness like `pnpm sfx:import` does and encodes AAC (.m4a).
 *
 *   pnpm sfx:synth                 # every synthesized sound
 *   pnpm sfx:synth --wav <dir>     # also keep the WAVs there, to listen to or inspect
 */
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { cueFile } from '../src/audio/cues';
import { SYNTH_SOURCES, type SynthCueId } from './sfx-sources';

const SYNTH_CUE_IDS = Object.keys(SYNTH_SOURCES).filter((id): id is SynthCueId => id in SYNTH_SOURCES);

import { encodeAac } from './lib/aac';
import { flagValue } from './lib/args';
import { RATE, shape, wav } from './sfx-wav';

const keep = flagValue('wav');
const ID_COLUMN = 16;
/** 16-bit mono WAV: two bytes per sample. */
const BYTES_PER_SAMPLE = 2;
if (keep) {
  mkdirSync(keep, { recursive: true });
}
const tmp = join('public/sfx', '.synth.wav');
try {
  for (const id of SYNTH_CUE_IDS) {
    const render = SYNTH_SOURCES[id];
    const bytes = wav(shape(render()));
    writeFileSync(tmp, bytes);
    if (keep) {
      writeFileSync(join(keep, `${id}.wav`), bytes);
    }
    encodeAac(tmp, join('public', cueFile(id, 0)));
    const seconds = bytes.length / BYTES_PER_SAMPLE / RATE;
    console.log(`${id.padEnd(ID_COLUMN)} ${seconds.toFixed(2)} s`);
  }
} finally {
  rmSync(tmp, { force: true });
}
