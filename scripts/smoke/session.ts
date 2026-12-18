import { join } from 'node:path';
import type { Page } from 'playwright-core';

export interface Session {
  page: Page;
  url: string;
  shot: (name: string) => Promise<unknown>;
}

/** Longest wait for entrance animations before a screenshot is taken anyway. */
const SETTLE_TIMEOUT_MS = 3000;

/** Waits for finite animations (entrances, screen changes) to finish; looping ones are ignored. */
function settle(page: Page): Promise<unknown> {
  return page.evaluate(async (timeoutMs) => {
    const finite = document
      .getAnimations()
      .filter((animation) => animation.effect?.getComputedTiming().iterations !== Number.POSITIVE_INFINITY);
    const done = Promise.all(finite.map((animation) => animation.finished.catch(() => undefined)));
    await Promise.race([done, new Promise((resolve) => setTimeout(resolve, timeoutMs))]);
  }, SETTLE_TIMEOUT_MS);
}

export function makeSession(page: Page, url: string, outDir: string): Session {
  return {
    page,
    url,
    shot: async (name) => {
      await settle(page);
      return page.screenshot({ path: join(outDir, `${name}.png`) });
    },
  };
}

/** Calls a window.spellfuse debug hook (only present with ?debug, see src/ui/debug.ts). */
export function debugCall(page: Page, hook: string, ...args: unknown[]): Promise<unknown> {
  return page.evaluate(
    ([name, hookArgs]) => {
      // The debug hooks live on window (src/ui/debug.ts); TypeScript can't see them from here.
      const hooks = (window as unknown as { spellfuse: Record<string, (...values: unknown[]) => unknown> })
        .spellfuse;
      const call = hooks[String(name)];
      if (!call) {
        throw new Error(`No debug hook ${String(name)}`);
      }
      return call(...(hookArgs as unknown[]));
    },
    [hook, args] as const,
  );
}
