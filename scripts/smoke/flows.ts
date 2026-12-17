import { S } from './selectors';
import { debugCall, type Session } from './session';

/** From the Quick Match screen: start the match and wait for the mulligan. */
async function startMatch({ page }: Session) {
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await page.getByRole('button', { name: /Keep this hand|Replace/ }).waitFor();
}

/** Click the first highlighted target, up to `n` times (multi-step actions). */
async function resolveTargets({ page }: Session, n: number) {
  for (let k = 0; k < n; k++) {
    const cand = page.locator(S.anyCandidate).first();
    if (!(await cand.count())) return;
    await cand.click();
  }
}

/** Play several turns: play cards through their main action, attack, end the turn. */
export async function playMatch(s: Session) {
  const { page, shot } = s;
  await page.goto(s.url);
  await page.getByRole('button', { name: 'Quick Match' }).click();
  await shot('1-menu-quick');
  await startMatch(s);
  await shot('2-mulligan');
  await page.getByRole('button', { name: /Keep this hand/ }).click();
  for (let turn = 0; turn < 8; turn++) {
    await page.waitForSelector(`${S.endTurnReady}, ${S.gameOver}`, { timeout: 60_000 });
    if (await page.locator(S.gameOver).count()) break;
    for (let i = 0; i < 4; i++) {
      const playable = page.locator(S.playableHandCard).first();
      if (!(await playable.count())) break;
      await playable.click();
      // A selected card always shows its runes; a missing bar means the UI broke, not "nothing to play".
      await page.locator(S.cardActions).waitFor({ timeout: 5000 });
      const chip = page.locator(S.primaryChip).first();
      if (!(await chip.count())) break;
      await chip.click();
      await resolveTargets(s, 3);
      await page.keyboard.press('Escape');
    }
    if (turn === 2) await shot('3-battle-midgame');
    for (let i = 0; i < 6; i++) {
      const attacker = page.locator(S.readyAttacker).first();
      if (!(await attacker.count())) break;
      await attacker.click();
      await resolveTargets(s, 1);
      await page.waitForTimeout(150);
    }
    await page.keyboard.press('Escape');
    if (await page.locator(S.gameOver).count()) break;
    const end = page.locator(S.endTurn);
    if (await end.isEnabled()) await end.click();
    await page
      .waitForFunction((sel) => !document.querySelector(sel), S.thinking, { timeout: 60_000 })
      .catch(() => {});
    await page.waitForTimeout(400);
  }
  await shot('4-battle-later');
  await page.getByRole('button', { name: /Leave/ }).click();
}

/** Drive a Fusion and an Infusion → Ascension through the real UI and check the results. */
export async function mechanics(s: Session) {
  const { page, shot } = s;
  await page.goto(`${s.url}?debug`);
  await page.getByRole('button', { name: 'Quick Match' }).click();
  await startMatch(s);
  await page.getByRole('button', { name: /Keep this hand/ }).click();
  await page.waitForSelector(S.endTurnReady, { timeout: 60_000 });
  await debugCall(page, 'clearBoard', 0);
  await debugCall(page, 'clearBoard', 1);
  await debugCall(page, 'clearGlyphs', 1);
  await debugCall(page, 'setMana', 0, 10);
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
  await page.locator(S.handCard, { hasText: 'Cinder Flick' }).click();
  await page.getByRole('button', { name: /^Cast/ }).click();
  await page.locator(S.enemyHeroCandidate).click(); // Cinder Flick → enemy hero
  await page.locator(S.altarCharged).waitFor();
  await page.locator(S.handFusable, { hasText: 'Kettle Boil' }).click();
  await shot('mech-1-altar-charged');
  await page.getByRole('button', { name: /^Fuse → Blaze/ }).click();
  await page.locator(S.enemyUnitCandidate).first().click(); // Kettle Boil → golem
  await page.locator(S.altarSpent).waitFor();
  await page.waitForTimeout(300);
  const dealt = before - ((await debugCall(page, 'health', 1)) as number);
  if (dealt !== 2 + 3) throw new Error(`Fusion: expected 5 damage to the enemy hero, got ${dealt}`);
  await shot('mech-2-after-fusion');
  // Infusion: Frost Nip (water) then Barkskin Balm (earth) → Ascended (Bloom)
  for (const name of ['Frost Nip', 'Barkskin Balm']) {
    await page.locator(S.handCard, { hasText: name }).click();
    await page.getByRole('button', { name: /^Infuse/ }).click();
    await page.locator(S.myUnitCandidate).first().click();
    await page.waitForTimeout(200);
  }
  if (!(await page.locator(S.myAscendedUnit).count())) throw new Error('Infusion: the unit did not ascend');
  await page.waitForTimeout(700);
  await shot('mech-3-ascended');
  await page.getByRole('button', { name: /Leave/ }).click();
}

/** Visit the other screens, including a phone-sized menu. */
export async function tour({ page, shot }: Session) {
  const back = () => page.getByRole('button', { name: 'Back', exact: true }).click();
  await page.getByRole('button', { name: 'Card Library' }).click();
  await page.waitForTimeout(800);
  await shot('5-library');
  await back();
  await page.getByRole('button', { name: /Arena/ }).click();
  await page.getByRole('button', { name: 'Start a new run' }).click();
  await shot('6-arena-hero');
  await page.locator(S.pickButton).first().click();
  // The chosen mage animates out before the draft deals its first cards.
  await page.waitForTimeout(1500);
  await shot('7-arena-draft');
  await back();
  await page.getByRole('button', { name: 'How to Play' }).click();
  await shot('8-howto');
  await page.setViewportSize({ width: 390, height: 844 });
  await back();
  await shot('9-menu-phone');
}
