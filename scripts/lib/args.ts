/** Command-line flags for the scripts: `--name value`, `--flag`, and comma lists. */

const argv = (): string[] => process.argv.slice(2);

/** The value after `--name`, or undefined when the flag is absent. */
export function flagValue(name: string): string | undefined {
  const args = argv();
  const index = args.indexOf(`--${name}`);
  return index >= 0 ? args[index + 1] : undefined;
}

/** Is `--name` present? */
export const hasFlag = (name: string): boolean => argv().includes(`--${name}`);

/** `--name a,b,c` as a trimmed list, or undefined. */
export const flagList = (name: string): string[] | undefined =>
  flagValue(name)
    ?.split(',')
    .map((item) => item.trim())
    .filter(Boolean);

/** A whole-number flag with a default; throws on anything else. */
export function wholeNumberFlag(name: string, fallback: number): number {
  const raw = flagValue(name);
  const value = raw === undefined ? fallback : Number(raw);
  if (!Number.isInteger(value)) {
    throw new Error(`--${name} must be a whole number (got "${raw}")`);
  }
  return value;
}

/** The n-th positional argument (0-based, flags not skipped), or undefined. */
export const positional = (index: number): string | undefined => argv()[index];
