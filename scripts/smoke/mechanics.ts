import { getDB } from '../../src/content/db';
import { MATCH, startMatch, WAIT_MS } from './flows';
import { SELECTORS } from './selectors';
import { debugCall, type Session } from './session';

/** Fusion check: Cinder Flick (2) then the Blaze Reaction (3) hit the enemy hero. */
const FUSION_DAMAGE = { flick: 2, blaze: 3 } as const;
const db = getDB();

/** Drive a Fusion and an Infusion → Ascension through the real UI and check the results. */
export async function mechanics(session: Session) {
  const { page, shot } = session;
  await page.goto(`${session.url}?debug`);
  await page.getByRole('button', { name: 'Quick Match' }).click();
  await startMatch(session);
  await page.getByRole('button', { name: /Keep this hand/ }).click();
  await page.waitForSelector(SELECTORS.endTurnReady, { timeout: MATCH.turnTimeoutMs });
  await debugCall(page, 'clearBoard', 0);
  await debugCall(page, 'clearBoard', 1);
  await debugCall(page, 'clearGlyphs', 1);
  await debugCall(page, 'setMana', 0, db.rules.maxMana);
  await debugCall(page, 'addUnit', 1, 'earth-moss-golem');
  await debugCall(page, 'addUnit', 0, 'earth-mushroom-elder');
  await debugCall(page, 'setHand', 0, [
    'fire-cinder-flick',
    'fire-kettle-boil',
    'water-frost-nip',
    'earth-barkskin-balm',
  ]);
  const before = (await debugCall(page, 'health', 1)) as number;
  // Fusion: Cinder Flick charges the Fusion Altar, then Kettle Boil fuses with it (Fire + Fire = Blaze)
  await page.locator(SELECTORS.handCard, { hasText: 'Cinder Flick' }).click();
  await page.getByRole('button', { name: /^Cast/ }).click();
  await page.locator(SELECTORS.enemyHeroCandidate).click(); // Cinder Flick → enemy hero
  await page.locator(SELECTORS.altarCharged).waitFor();
  await page.locator(SELECTORS.handFusable, { hasText: 'Kettle Boil' }).click();
  await shot('mech-1-altar-charged');
  await page.getByRole('button', { name: /^Fuse → Blaze/ }).click();
  await page.locator(SELECTORS.enemyUnitCandidate).first().click(); // Kettle Boil → golem
  await page.locator(SELECTORS.altarSpent).waitFor();
  await page.waitForTimeout(WAIT_MS.afterFusion);
  const dealt = before - ((await debugCall(page, 'health', 1)) as number);
  if (dealt !== FUSION_DAMAGE.flick + FUSION_DAMAGE.blaze) {
    throw new Error(`Fusion: expected 5 damage to the enemy hero, got ${dealt}`);
  }
  await shot('mech-2-after-fusion');
  // Infusion: Frost Nip (water) then Barkskin Balm (earth) → Ascended (Bloom)
  for (const name of ['Frost Nip', 'Barkskin Balm']) {
    await page.locator(SELECTORS.handCard, { hasText: name }).click();
    await page.getByRole('button', { name: /^Infuse/ }).click();
    await page.locator(SELECTORS.myUnitCandidate).first().click();
    await page.waitForTimeout(WAIT_MS.afterInfusion);
  }
  if (!(await page.locator(SELECTORS.myAscendedUnit).count())) {
    throw new Error('Infusion: the unit did not ascend');
  }
  await page.waitForTimeout(WAIT_MS.ascension);
  await shot('mech-3-ascended');
  await page.getByRole('button', { name: /Leave/ }).click();
}
