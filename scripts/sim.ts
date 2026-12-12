/**
 * Balance simulator: AI-vs-AI games with a markdown report in reports/.
 *
 *   pnpm sim                         # starter-deck round robin, 100 games per pairing
 *   pnpm sim --games 400             # more games
 *   pnpm sim --mode ladder           # Hard vs Normal, Normal vs Easy
 *   pnpm sim --mode arena            # random AI-drafted decks
 *   pnpm sim --set fusionDiscount=0  # override any content/rules.json value
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { buildDB, rawContent } from '../src/content/db';
import { parseSimArgs } from '../src/sim/args';
import { runSimulation } from '../src/sim/modes';
import { renderReport, reportJson } from '../src/sim/report';

const options = parseSimArgs(process.argv.slice(2));
const db = buildDB(rawContent, options.overrides);
const t0 = Date.now();
const stats = runSimulation(db, options, () => process.stdout.write('.'));
const lines = renderReport(db, stats, options, (Date.now() - t0) / 1000);

mkdirSync('reports', { recursive: true });
const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const file = `reports/balance-${options.mode}-${stamp}.md`;
writeFileSync(file, lines.join('\n'));
writeFileSync(file.replace(/\.md$/, '.json'), JSON.stringify(reportJson(stats, options), null, 2));
console.log(`\n${lines.slice(0, 18).join('\n')}\n\nFull report: ${file}`);
