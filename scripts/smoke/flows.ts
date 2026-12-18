import { SELECTORS } from './selectors';
import type { Session } from './session';

/** How far the smoke test drives a match, and how long it waits for animations (ms). */
export const MATCH = {
  turns: 8,
  cardsPerTurn: 4,
  attacksPerTurn: 6,
  /** A card's action may ask for up to three targets (spell, reaction, Prism). */
  targetsPerCard: 3,
  screenshotTurn: 2,
  turnTimeoutMs: 60_000,
  runesTimeoutMs: 5000,
  afterAttackMs: 150,
  afterTurnMs: 400,
} as const;
export const WAIT_MS = {
  afterFusion: 300,
  afterInfusion: 200,
  ascension: 700,
  library: 800,
  draftDeal: 1500,
} as const;
const PHONE_VIEWPORT = { width: 390, height: 844 } as const;

/** From the Quick Match screen: start the match and wait for the mulligan. */
export async function startMatch({ page }: Session) {
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await page.getByRole('button', { name: /Keep this hand|Replace/ }).waitFor();
}

/** Click the first highlighted target, up to `times` times (multi-step actions). */
async function resolveTargets({ page }: Session, times: number) {
  for (let click = 0; click < times; click++) {
    const candidate = page.locator(SELECTORS.anyCandidate).first();
    if (!(await candidate.count())) {
      return;
    }
    await candidate.click();
  }
}

/** Plays hand cards through their main action. */
async function playCards(session: Session) {
  const { page } = session;
  for (let card = 0; card < MATCH.cardsPerTurn; card++) {
    const playable = page.locator(SELECTORS.playableHandCard).first();
    if (!(await playable.count())) {
      return;
    }
    await playable.click();
    // A selected card always shows its runes; a missing bar means the UI broke, not "nothing to play".
    await page.locator(SELECTORS.cardActions).waitFor({ timeout: MATCH.runesTimeoutMs });
    const chip = page.locator(SELECTORS.primaryChip).first();
    if (!(await chip.count())) {
      return;
    }
    await chip.click();
    await resolveTargets(session, MATCH.targetsPerCard);
    await page.keyboard.press('Escape');
  }
}

async function attackWithEverything(session: Session) {
  const { page } = session;
  for (let attack = 0; attack < MATCH.attacksPerTurn; attack++) {
    const attacker = page.locator(SELECTORS.readyAttacker).first();
    if (!(await attacker.count())) {
      break;
    }
    await attacker.click();
    await resolveTargets(session, 1);
    await page.waitForTimeout(MATCH.afterAttackMs);
  }
  await page.keyboard.press('Escape');
}

/** Play several turns: play cards through their main action, attack, end the turn. */
export async function playMatch(session: Session) {
  const { page, shot } = session;
  await page.goto(session.url);
  await page.getByRole('button', { name: 'Quick Match' }).click();
  await shot('1-menu-quick');
  await startMatch(session);
  await shot('2-mulligan');
  await page.getByRole('button', { name: /Keep this hand/ }).click();
  for (let turn = 0; turn < MATCH.turns; turn++) {
    await page.waitForSelector(`${SELECTORS.endTurnReady}, ${SELECTORS.gameOver}`, {
      timeout: MATCH.turnTimeoutMs,
    });
    if (await page.locator(SELECTORS.gameOver).count()) {
      break;
    }
    await playCards(session);
    if (turn === MATCH.screenshotTurn) {
      await shot('3-battle-midgame');
    }
    await attackWithEverything(session);
    if (await page.locator(SELECTORS.gameOver).count()) {
      break;
    }
    const end = page.locator(SELECTORS.endTurn);
    if (await end.isEnabled()) {
      await end.click();
    }
    await page
      .waitForFunction((selector) => !document.querySelector(selector), SELECTORS.thinking, {
        timeout: MATCH.turnTimeoutMs,
      })
      .catch(() => undefined);
    await page.waitForTimeout(MATCH.afterTurnMs);
  }
  await shot('4-battle-later');
  await page.getByRole('button', { name: /Leave/ }).click();
}

/** Visit the other screens, including a phone-sized menu. */
export async function tour({ page, shot }: Session) {
  const back = () => page.getByRole('button', { name: 'Back', exact: true }).click();
  await page.getByRole('button', { name: 'Card Library' }).click();
  await page.waitForTimeout(WAIT_MS.library);
  await shot('5-library');
  await back();
  await page.getByRole('button', { name: /Arena/ }).click();
  await page.getByRole('button', { name: 'Start a new run' }).click();
  await shot('6-arena-hero');
  await page.locator(SELECTORS.pickButton).first().click();
  // The chosen mage animates out before the draft deals its first cards.
  await page.waitForTimeout(WAIT_MS.draftDeal);
  await shot('7-arena-draft');
  await back();
  await page.getByRole('button', { name: 'How to Play' }).click();
  await shot('8-howto');
  await page.setViewportSize(PHONE_VIEWPORT);
  await back();
  await shot('9-menu-phone');
}
