/**
 * Applies a balance patch to the per-card JSON files.
 *
 *   pnpm tsx scripts/patch-cards.ts patch.json
 *
 * patch.json maps card ids to the fields to change; `null` removes a field:
 *   { "fire-kiln-elder": { "attack": 4 }, "air-chime-bat": { "balance": null } }
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { cardFiles } from './node-content';

const file = process.argv[2];
if (!file) {
  console.error('Usage: pnpm tsx scripts/patch-cards.ts patch.json');
  process.exit(1);
}
const patch = JSON.parse(readFileSync(file, 'utf8')) as Record<string, Record<string, unknown>>;
const files = cardFiles();
const missing: string[] = [];
for (const [id, fields] of Object.entries(patch)) {
  const path = files.get(id);
  if (!path) {
    missing.push(id);
    continue;
  }
  const card = JSON.parse(readFileSync(path, 'utf8')) as Record<string, unknown>;
  for (const [field, value] of Object.entries(fields)) {
    if (value === null) {
      delete card[field];
    } else {
      card[field] = value;
    }
  }
  writeFileSync(path, `${JSON.stringify(card, null, 2)}\n`);
}
console.log(`Patched ${Object.keys(patch).length - missing.length} cards.`);
if (missing.length) {
  console.error(`Unknown ids: ${missing.join(', ')}`);
  process.exit(1);
}
console.log('Run "pnpm cards:check" to re-check budgets.');
