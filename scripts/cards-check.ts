/**
 * Validates the card database and reports art status.
 *
 *   pnpm cards:check          # schema, references, budgets, starter decks, missing images
 *   pnpm cards:check --fix    # also points JSON image paths at images saved as .webp/.jpg
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { deckProblems } from '../src/ai/deckbuilder';
import { cardBalance } from '../src/balance/score';
import { ContentError, getDB } from '../src/content/db';
import { allArtEntries } from '../src/content/prompts';
import { findImage } from './node-content';

const fix = process.argv.includes('--fix');
let errors = 0;

let db: ReturnType<typeof getDB>;
try {
  db = getDB();
} catch (e) {
  if (e instanceof ContentError) {
    console.error(`✗ ${e.message}`);
    process.exit(1);
  }
  throw e;
}
console.log(
  `✓ Schema OK: ${db.pool.length} cards, ${[...db.cards.values()].filter((c) => c.token).length} tokens, ${db.heroList.length} heroes`,
);

const off = db.pool.map((c) => cardBalance(db, c)).filter((b) => !b.ok);
if (off.length) {
  errors += off.length;
  console.error(
    `✗ ${off.length} cards outside the point budget (add "balance": {"note": "..."} if intended):`,
  );
  for (const b of off)
    console.error(
      `    ${b.id}: score ${b.score} vs budget ${b.budget} (${b.delta > 0 ? '+' : ''}${b.delta})`,
    );
} else console.log('✓ All cards within the point budget');

for (const d of db.decks) {
  const p = deckProblems(db, d.hero, d.secondary, d.cards);
  if (p.length) {
    errors += p.length;
    console.error(`✗ Deck "${d.name}": ${p.join('; ')}`);
  }
}
if (!errors) console.log(`✓ ${db.decks.length} starter decks are legal`);

// ── art ──
const entries = allArtEntries(db);
const missing: string[] = [];
const renamed: [string, string][] = [];
for (const e of entries) {
  const r = findImage(e.image);
  if (r.exact) continue;
  if (r.found) renamed.push([e.image, r.found]);
  else missing.push(e.image);
}
console.log(
  `\nArt: ${entries.length - missing.length}/${entries.length} images present (drop files into public/<path>).`,
);
if (renamed.length) {
  console.log(`  ${renamed.length} images use a different extension than the JSON says:`);
  for (const [a, b] of renamed) console.log(`    ${a} → ${b}`);
  if (fix) {
    for (const file of [
      'content/heroes.json',
      'content/tokens.json',
      ...['fire', 'water', 'earth', 'air', 'arcane'].map((e) => `content/cards/${e}.json`),
    ]) {
      let text = readFileSync(file, 'utf8');
      for (const [a, b] of renamed) text = text.split(`"${a}"`).join(`"${b}"`);
      writeFileSync(file, text);
    }
    console.log('  ✓ JSON image paths updated');
  } else console.log('  Run with --fix to update the JSON paths.');
}
if (missing.length) {
  console.log(
    `  Missing (${missing.length}) — these show a styled text placeholder in the game. Run "pnpm cards:prompts" for the prompts.`,
  );
  if (process.argv.includes('--list')) for (const m of missing) console.log(`    public/${m}`);
}
process.exit(errors ? 1 : 0);
