/**
 * Validates the card database and reports art status.
 *
 *   pnpm cards:check          # schema, references, budgets, starter decks, missing images
 *   pnpm cards:check --fix    # also points JSON image paths at images saved as .webp/.jpg
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { deckProblems } from '../src/ai/deckRules';
import { cardBalance } from '../src/balance/score';
import { ContentError, getDB } from '../src/content/db';
import { allArtEntries } from '../src/content/prompts';
import { hasFlag } from './lib/args';
import { cardFiles, findImage } from './node-content';

const fix = hasFlag('fix');
let errors = 0;

let db: ReturnType<typeof getDB>;
try {
  db = getDB();
} catch (error) {
  if (error instanceof ContentError) {
    console.error(`✗ ${error.message}`);
    process.exit(1);
  }
  throw error;
}
console.log(
  `✓ Schema OK: ${db.pool.length} cards, ${[...db.cards.values()].filter((card) => card.token).length} tokens, ${db.heroList.length} heroes`,
);

const off = db.pool.map((card) => cardBalance(db, card)).filter((balance) => !balance.ok);
if (off.length) {
  errors += off.length;
  console.error(
    `✗ ${off.length} cards outside the point budget (add "balance": {"note": "..."} if intended):`,
  );
  for (const balance of off) {
    const sign = balance.delta > 0 ? '+' : '';
    console.error(
      `    ${balance.id}: score ${balance.score} vs budget ${balance.budget} (${sign}${balance.delta})`,
    );
  }
} else {
  console.log('✓ All cards within the point budget');
}

for (const deck of db.decks) {
  const problems = deckProblems(db, deck.hero, deck.secondary, deck.cards);
  if (problems.length) {
    errors += problems.length;
    console.error(`✗ Deck "${deck.name}": ${problems.join('; ')}`);
  }
}
if (!errors) {
  console.log(`✓ ${db.decks.length} starter decks are legal`);
}

// ── art ──
const entries = allArtEntries(db);
const missing: string[] = [];
const renamed: [string, string][] = [];
for (const entry of entries) {
  const image = findImage(entry.image);
  if (image.exact) {
    continue;
  }
  if (image.found) {
    renamed.push([entry.image, image.found]);
  } else {
    missing.push(entry.image);
  }
}
console.log(
  `\nArt: ${entries.length - missing.length}/${entries.length} images present (drop files into public/<path>).`,
);
if (renamed.length) {
  console.log(`  ${renamed.length} images use a different extension than the JSON says:`);
  for (const [from, to] of renamed) {
    console.log(`    ${from} → ${to}`);
  }
  if (fix) {
    for (const file of [
      'content/heroes.json',
      'content/boards.json',
      'content/menu.json',
      ...cardFiles().values(),
    ]) {
      let text = readFileSync(file, 'utf8');
      for (const [from, to] of renamed) {
        text = text.split(`"${from}"`).join(`"${to}"`);
      }
      writeFileSync(file, text);
    }
    console.log('  ✓ JSON image paths updated');
  } else {
    console.log('  Run with --fix to update the JSON paths.');
  }
}
if (missing.length) {
  console.log(
    `  Missing (${missing.length}) — these show a styled text placeholder in the game. Run "pnpm cards:prompts" for the prompts.`,
  );
  if (hasFlag('list')) {
    for (const image of missing) {
      console.log(`    public/${image}`);
    }
  }
}
process.exit(errors ? 1 : 0);
