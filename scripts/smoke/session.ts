import { join } from 'node:path';
import type { Page } from 'playwright-core';

export interface Session {
  page: Page;
  url: string;
  shot: (name: string) => Promise<unknown>;
}

export function makeSession(page: Page, url: string, outDir: string): Session {
  return { page, url, shot: (name) => page.screenshot({ path: join(outDir, `${name}.png`) }) };
}

/** Calls a window.spellfuse debug hook (only present with ?debug, see src/ui/debug.ts). */
export function debugCall(page: Page, fn: string, ...args: unknown[]) {
  return page.evaluate(
    ([f, a]) => {
      const hooks = (window as unknown as { spellfuse: Record<string, (...x: unknown[]) => unknown> })
        .spellfuse;
      return hooks[f as string]!(...(a as unknown[]));
    },
    [fn, args] as const,
  );
}
