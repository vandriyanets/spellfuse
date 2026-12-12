/**
 * Browser smoke test: serves dist/ with `vite preview`, drives the game in your
 * installed Chrome (headless) and saves screenshots.
 *
 *   pnpm build && pnpm smoke [outDir]
 */
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { mechanics, playMatch, tour } from './flows';
import { makeSession } from './session';

const out = process.argv[2] ?? 'reports/screens';
mkdirSync(out, { recursive: true });
const CHROME =
  process.env.CHROME_PATH ??
  (process.platform === 'darwin'
    ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
    : 'google-chrome');

const server = await preview({ preview: { port: 4179, strictPort: true }, logLevel: 'silent' });
const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors: string[] = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => {
  if (m.type() === 'error' && !m.text().includes('Failed to load resource')) errors.push(m.text());
});

try {
  const session = makeSession(page, 'http://localhost:4179/', out);
  await playMatch(session);
  await mechanics(session);
  await tour(session);
} finally {
  await browser.close();
  await new Promise<void>((r) => server.httpServer.close(() => r()));
}
if (errors.length) {
  console.error(`Console errors:\n${errors.join('\n')}`);
  process.exit(1);
}
console.log(`Smoke test passed. Screenshots in ${out}/`);
