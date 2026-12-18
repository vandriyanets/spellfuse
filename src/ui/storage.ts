import type { ZodType } from 'zod';

/** localStorage helpers that never throw (private mode, blocked storage, ...). */

/**
 * The value saved under `key`, if there is one and it matches `schema` (saves from older versions or
 * edited by hand may not); otherwise null, and a warning for a save that doesn't match.
 */
export function loadParsed<T>(key: string, schema: ZodType<T>): T | null {
  try {
    const raw = globalThis.localStorage?.getItem(key);
    if (!raw) {
      return null;
    }
    const parsed = schema.safeParse(JSON.parse(raw));
    if (parsed.success) {
      return parsed.data;
    }
    console.warn(`Ignoring the saved "${key}": it doesn't match the current format.`);
    return null;
  } catch {
    return null;
  }
}

export function save(key: string, value: unknown): void {
  try {
    if (value === null) {
      globalThis.localStorage?.removeItem(key);
    } else {
      globalThis.localStorage?.setItem(key, JSON.stringify(value));
    }
  } catch {
    /* ignore */
  }
}
