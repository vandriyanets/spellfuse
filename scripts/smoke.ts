/**
 * Browser smoke test: builds nothing itself, serves dist/ with `vite preview`,
 * drives the game in your installed Chrome (headless) and saves screenshots.
 *
 *   pnpm build && pnpm smoke [outDir]
 */
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { preview } from 'vite';

const out = process.argv[2] ?? 'reports/screens';
mkdirSync(out, { recursive: true });
const CHROME =
  process.env.CHROME_PATH ??
  (process.platform === 'darwin'
    ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
    : 'google-chrome');

const server = await preview({ preview: { port: 4179, strictPort: true }, logLevel: 'silent' });
const url = 'http://localhost:4179/';
const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors: string[] = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => {
  if (m.type() === 'error' && !m.text().includes('Failed to load resource')) errors.push(m.text());
});
const shot = (name: string) => page.screenshot({ path: join(out, `${name}.png`) });

/** Drive a Fusion and an Infusion -> Ascension through the real UI and check the results. */
async function mechanics() {
  await page.goto(`${url}?debug`);
  await page.getByRole('button', { name: 'Quick Match' }).click();
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await page.getByRole('button', { name: /Keep this hand/ }).click();
  await page.waitForSelector('.end-turn:not([disabled])', { timeout: 60_000 });
  const sf = (fn: string, ...args: unknown[]) =>
    page.evaluate(([f, a]) => (window as any).spellfuse[f as string](...(a as unknown[])), [
      fn,
      args,
    ] as const);
  await sf('clearBoard', 0);
  await sf('clearBoard', 1);
  await sf('clearGlyphs', 1);
  await sf('setMana', 0, 10);
  await sf('addUnit', 1, 'earth-moss-golem');
  await sf('addUnit', 0, 'earth-mushroom-elder');
  await sf('setHand', 0, ['fire-cinder-flick', 'fire-kettle-boil', 'water-frost-nip', 'earth-barkskin-balm']);
  const enemyHp = () =>
    page.evaluate(() => (window as any).spellfuse.useStore.getState().battle.game.players[1].health);
  const before = await enemyHp();
  // Fusion: Cinder Flick + Kettle Boil (Fire+Fire = Blaze)
  await page.locator('.hand .card', { hasText: 'Cinder Flick' }).click();
  await page.getByRole('button', { name: 'Fuse…' }).click();
  await page.locator('.hand .card.candidate', { hasText: 'Kettle Boil' }).click();
  await page.getByText('Reaction: Blaze').waitFor();
  await shot('mech-1-fusion-tray');
  await page.getByRole('button', { name: 'Fuse!' }).click();
  await page.locator('.side.top .hero.candidate .portrait').click(); // Cinder Flick -> enemy hero
  await page.locator('.lane.theirs .unit.candidate').first().click(); // Kettle Boil -> golem
  await page.waitForTimeout(300);
  const after = await enemyHp();
  if (before - after !== 2 + 3)
    throw new Error(`Fusion: expected 5 damage to the enemy hero, got ${before - after}`);
  await shot('mech-2-after-fusion');
  // Infusion: Frost Nip (water) then Barkskin Balm (earth) into the Mushroom Elder -> Ascended (Bloom)
  for (const name of ['Frost Nip', 'Barkskin Balm']) {
    await page.locator('.hand .card', { hasText: name }).click();
    await page.getByRole('button', { name: /^Infuse/ }).click();
    await page.locator('.lane.mine .unit.candidate').first().click();
    await page.waitForTimeout(200);
  }
  if (!(await page.locator('.lane.mine .unit.ascended').count()))
    throw new Error('Infusion: unit did not ascend');
  await page.waitForTimeout(700);
  await shot('mech-3-ascended');
  await page.getByRole('button', { name: /Leave/ }).click();
}

try {
  await page.goto(url);
  await page.getByRole('button', { name: 'Quick Match' }).click();
  await shot('1-menu-quick');
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await page.getByRole('button', { name: /Keep this hand|Replace/ }).waitFor();
  await shot('2-mulligan');
  await page.getByRole('button', { name: /Keep this hand/ }).click();
  // Play several turns: play what we can via the first chip, attack, end turn.
  for (let turn = 0; turn < 8; turn++) {
    await page.waitForSelector('.end-turn:not([disabled]), .overlay h1', { timeout: 60_000 });
    if (await page.locator('.overlay h1').count()) break;
    for (let i = 0; i < 4; i++) {
      const playable = page.locator('.hand .card.playable').first();
      if (!(await playable.count())) break;
      await playable.click();
      const chip = page.locator('.chips .btn.primary:not([disabled])').first();
      if (!(await chip.count())) {
        await page.keyboard.press('Escape');
        break;
      }
      await chip.click();
      // Resolve any target prompt by clicking the first highlighted candidate.
      for (let k = 0; k < 3; k++) {
        const cand = page.locator('.unit.candidate:not([inert]), .hero.candidate .portrait').first();
        if (!(await cand.count())) break;
        await cand.click();
      }
      await page.keyboard.press('Escape');
    }
    if (turn === 2) await shot('3-battle-midgame');
    for (let i = 0; i < 6; i++) {
      const attacker = page.locator('.lane.mine .unit.can-attack:not([inert])').first();
      if (!(await attacker.count())) break;
      await attacker.click();
      const target = page.locator('.unit.candidate:not([inert]), .hero.candidate .portrait').first();
      if (!(await target.count())) {
        await page.keyboard.press('Escape');
        break;
      }
      await target.click();
      await page.waitForTimeout(150);
    }
    if (await page.locator('.overlay h1').count()) break; // the game ended during our attacks
    const end = page.locator('.end-turn');
    if (await end.isEnabled()) await end.click();
    await page
      .waitForFunction(() => !document.querySelector('.thinking'), null, { timeout: 60_000 })
      .catch(() => {});
    await page.waitForTimeout(400);
  }
  await shot('4-battle-later');
  await page.getByRole('button', { name: /Leave/ }).click();
  await mechanics();
  await page.getByRole('button', { name: 'Card Library' }).click();
  await page.waitForTimeout(800);
  await shot('5-library');
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await page.getByRole('button', { name: /Arena/ }).click();
  await page.getByRole('button', { name: 'Start a new run' }).click();
  await shot('6-arena-hero');
  await page.locator('.pick').first().click();
  await page.waitForTimeout(300);
  await shot('7-arena-draft');
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await page.getByRole('button', { name: 'How to Play' }).click();
  await shot('8-howto');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await shot('9-menu-phone');
} finally {
  await browser.close();
  await new Promise<void>((r) => server.httpServer.close(() => r()));
}
if (errors.length) {
  console.error(`Console errors:\n${errors.join('\n')}`);
  process.exit(1);
}
console.log(`Smoke test passed. Screenshots in ${out}/`);
