/**
 * Browser smoke test: serves dist/ with `vite preview`, drives the game in your
 * installed Chrome (headless) and saves screenshots.
 *
 *   pnpm build && pnpm smoke [outDir]
 */
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { CHROME_PATH } from '../lib/chrome';
import { playMatch, tour } from './flows';
import { mechanics } from './mechanics';
import { makeSession } from './session';

const out = process.argv[2] ?? 'reports/screens';
mkdirSync(out, { recursive: true });

const server = await preview({ preview: { port: 4179, strictPort: true }, logLevel: 'silent' });
const browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors: string[] = [];
page.on('pageerror', (error) => errors.push(String(error)));
page.on('console', (message) => {
  if (message.type() === 'error' && !message.text().includes('Failed to load resource')) {
    errors.push(message.text());
  }
});

try {
  const session = makeSession(page, 'http://localhost:4179/', out);
  await playMatch(session);
  await mechanics(session);
  await tour(session);
} finally {
  await browser.close();
  await new Promise<void>((resolve) => server.httpServer.close(() => resolve()));
}
if (errors.length) {
  console.error(`Console errors:\n${errors.join('\n')}`);
  process.exit(1);
}
console.log(`Smoke test passed. Screenshots in ${out}/`);
