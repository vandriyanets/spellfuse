/**
 * Generates battlefield, hero, hero power, card and token art with the `imagegen` CLI (~/projects/image-gen),
 * a batch at a time so each batch can be reviewed before generating more.
 * Uses the same prompts and order as `pnpm cards:prompts` (content/prompts.csv).
 *
 *   pnpm cards:images                         # next 5 missing images
 *   pnpm cards:images --limit 10              # next 10 missing images
 *   pnpm cards:images --only hero-fire,...    # (re)generate these ids, replacing their art
 *   pnpm cards:images --model <model-id>      # override imagegen's default model
 *   pnpm cards:images --provider mflux        # local and free (imagegen's own default may be a paid API)
 *   pnpm cards:images --dry-run               # list what would be generated
 */
import { execFileSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { homedir } from 'node:os';
import { extname, join, relative } from 'node:path';
import { getDB } from '../src/content/db';
import { allArtEntries } from '../src/content/prompts';
import { flagList, flagValue, hasFlag, wholeNumberFlag } from './lib/args';
import { findImage, PUBLIC_DIR } from './node-content';

/** Images generated per run unless --limit says otherwise. */
const DEFAULT_LIMIT = 5;
const ID_COLUMN = 28;

const only = flagList('only');
const limit = wholeNumberFlag('limit', DEFAULT_LIMIT);
const model = flagValue('model');
const provider = flagValue('provider');
if (!Number.isInteger(limit) || limit < 1) {
  throw new Error('--limit must be a positive whole number');
}

const entries = allArtEntries(getDB());
const missing = () => entries.filter((entry) => !findImage(entry.image).found);
const unknown = only?.filter((id) => !entries.some((entry) => entry.id === id)) ?? [];
if (unknown.length) {
  throw new Error(`Unknown id(s): ${unknown.join(', ')}`);
}
const todo = only ? entries.filter((entry) => only.includes(entry.id)) : missing().slice(0, limit);

if (hasFlag('dry-run') || !todo.length) {
  for (const entry of todo) {
    console.log(`${entry.id.padEnd(ID_COLUMN)} public/${entry.image}`);
  }
  console.log(`${todo.length} to generate, ${missing().length} missing in total.`);
  process.exit(0);
}

// `uv tool install` puts imagegen in ~/.local/bin, which may not be on PATH.
const env = { ...process.env, PATH: `${process.env.PATH}:${join(homedir(), '.local/bin')}` };
const failed: string[] = [];
let renamed = false;
for (const [index, entry] of todo.entries()) {
  process.stdout.write(`[${index + 1}/${todo.length}] ${entry.id} … `);
  const previous = findImage(entry.image).found;
  // No extension: imagegen picks the one matching the bytes the model returns.
  const out = join(PUBLIC_DIR, entry.image.replace(/\.[a-z]+$/, ''));
  const args = [
    '-',
    '-o',
    out,
    '-a',
    entry.aspect ?? '1:1',
    ...(provider ? ['-p', provider] : []),
    ...(model ? ['-m', model] : []),
  ];
  try {
    const saved = execFileSync('imagegen', args, { input: entry.prompt, env, stdio: 'pipe' })
      .toString()
      .trim();
    const rel = relative(PUBLIC_DIR, saved);
    if (previous && previous !== rel) {
      rmSync(join(PUBLIC_DIR, previous));
    }
    renamed ||= extname(rel) !== extname(entry.image);
    console.log(`public/${rel}`);
  } catch (err) {
    const { code, stderr } = err as { code?: string; stderr?: Buffer };
    if (code === 'ENOENT') {
      throw new Error('imagegen not found: see ~/projects/image-gen/README.md');
    }
    console.log(`failed\n  ${stderr?.toString().trim() || String(err)}`);
    failed.push(entry.id);
  }
}

console.log(
  `\nGenerated ${todo.length - failed.length}/${todo.length}; ${missing().length} images still missing.`,
);
if (renamed) {
  console.log('Some files are not .png: run `pnpm cards:check --fix` to update the JSON paths.');
}
if (failed.length) {
  console.log(`Retry the failures with: pnpm cards:images --only ${failed.join(',')}`);
  process.exit(1);
}
