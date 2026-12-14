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
import { findImage, PUBLIC_DIR } from './node-content';

const arg = (name: string) => {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
};
const only = arg('--only')
  ?.split(',')
  .map((s) => s.trim());
const limit = Number(arg('--limit') ?? 5);
const model = arg('--model');
const provider = arg('--provider');
if (!Number.isInteger(limit) || limit < 1) throw new Error('--limit must be a positive whole number');

const entries = allArtEntries(getDB());
const missing = () => entries.filter((e) => !findImage(e.image).found);
const unknown = only?.filter((id) => !entries.some((e) => e.id === id)) ?? [];
if (unknown.length) throw new Error(`Unknown id(s): ${unknown.join(', ')}`);
const todo = only ? entries.filter((e) => only.includes(e.id)) : missing().slice(0, limit);

if (process.argv.includes('--dry-run') || !todo.length) {
  for (const e of todo) console.log(`${e.id.padEnd(28)} public/${e.image}`);
  console.log(`${todo.length} to generate, ${missing().length} missing in total.`);
  process.exit(0);
}

// `uv tool install` puts imagegen in ~/.local/bin, which may not be on PATH.
const env = { ...process.env, PATH: `${process.env.PATH}:${join(homedir(), '.local/bin')}` };
const failed: string[] = [];
let renamed = false;
for (const [i, e] of todo.entries()) {
  process.stdout.write(`[${i + 1}/${todo.length}] ${e.id} … `);
  const previous = findImage(e.image).found;
  // No extension: imagegen picks the one matching the bytes the model returns.
  const out = join(PUBLIC_DIR, e.image.replace(/\.[a-z]+$/, ''));
  const args = [
    '-',
    '-o',
    out,
    '-a',
    e.aspect ?? '1:1',
    ...(provider ? ['-p', provider] : []),
    ...(model ? ['-m', model] : []),
  ];
  try {
    const saved = execFileSync('imagegen', args, { input: e.prompt, env, stdio: 'pipe' }).toString().trim();
    const rel = relative(PUBLIC_DIR, saved);
    if (previous && previous !== rel) rmSync(join(PUBLIC_DIR, previous));
    renamed ||= extname(rel) !== extname(e.image);
    console.log(`public/${rel}`);
  } catch (err) {
    const { code, stderr } = err as { code?: string; stderr?: Buffer };
    if (code === 'ENOENT') throw new Error('imagegen not found: see ~/projects/image-gen/README.md');
    console.log(`failed\n  ${stderr?.toString().trim() || String(err)}`);
    failed.push(e.id);
  }
}

console.log(
  `\nGenerated ${todo.length - failed.length}/${todo.length}; ${missing().length} images still missing.`,
);
if (renamed) console.log('Some files are not .png: run `pnpm cards:check --fix` to update the JSON paths.');
if (failed.length) {
  console.log(`Retry the failures with: pnpm cards:images --only ${failed.join(',')}`);
  process.exit(1);
}
