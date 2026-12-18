import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * Keeps source files small enough to read in one go.
 * Target ~150 lines; the hard limit leaves a little slack. Split a file by responsibility
 * (see the existing folders for the pattern) rather than raising the limit.
 */
const MAX_LINES = 160;
const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const SCANNED = ['src', 'scripts'];
const EXTENSIONS = /\.(ts|tsx|css)$/;

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      return sourceFiles(path);
    }
    return EXTENSIONS.test(entry.name) ? [path] : [];
  });
}

describe('file size guard', () => {
  it(`keeps every source file at or under ${MAX_LINES} lines`, () => {
    const tooBig = SCANNED.flatMap((folder) => sourceFiles(join(ROOT, folder)))
      .map((path) => ({
        file: relative(ROOT, path),
        lines: readFileSync(path, 'utf8').split('\n').length - 1,
      }))
      .filter((source) => source.lines > MAX_LINES)
      .map((source) => `${source.file}: ${source.lines} lines`);
    expect(tooBig).toEqual([]);
  });
});
