import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * Colors, stacking orders and easing curves are design tokens. Their raw values live only in
 * src/ui/styles/** (global.css, elements.css, motion.css, palette/*.css, palette.ts); everything
 * else refers to them by name: var(--gold), rgb(var(--black-rgb) / 0.4), var(--z-toast),
 * var(--ease-pop), or palette.ts in TypeScript. The shared keyframes in motion.css (sf-pop, sf-spin…)
 * are referenced as var(--anim-pop), or CSS Modules would rename them and the animation would not run.
 */
const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const UI_DIR = join(ROOT, 'src/ui');
const STYLES = join(UI_DIR, 'styles');

const CSS_RULES: [name: string, pattern: RegExp][] = [
  ['hex color', /#[0-9a-fA-F]{3,8}\b(?![^{]*\{)/],
  ['rgb()/hsl() color', /\b(?:rgba?|hsla?)\(\s*[0-9.]/],
  ['numeric z-index', /z-index:\s*-?\d/],
  ['cubic-bezier()', /cubic-bezier\(/],
  // CSS Modules rename bare animation names, so the shared keyframes go through var(--anim-*).
  ['shared keyframe by bare name', /(^|[^\w-])sf-[a-z]+\b/],
];
const TS_RULES: [name: string, pattern: RegExp][] = [
  ['hex color', /['"`]#[0-9a-fA-F]{3,8}\b/],
  ['rgb()/hsl() color', /\b(?:rgba?|hsla?)\(\s*[0-9.]/],
];

function filesUnder(dir: string, extension: RegExp): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      return path === STYLES ? [] : filesUnder(path, extension);
    }
    return extension.test(entry.name) ? [path] : [];
  });
}

function violations(files: string[], rules: [string, RegExp][]): string[] {
  return files.flatMap((file) =>
    readFileSync(file, 'utf8')
      .split('\n')
      .flatMap((line, index) =>
        rules
          .filter(([, pattern]) => pattern.test(line))
          .map(([name]) => `${relative(ROOT, file)}:${index + 1} raw ${name}: ${line.trim()}`),
      ),
  );
}

describe('design tokens', () => {
  it('keeps raw colors, z-indexes and easings out of component CSS', () => {
    expect(violations(filesUnder(UI_DIR, /\.css$/), CSS_RULES)).toEqual([]);
  });

  it('keeps raw colors out of UI TypeScript (palette.ts holds the ones TS needs)', () => {
    expect(violations(filesUnder(UI_DIR, /\.tsx?$/), TS_RULES)).toEqual([]);
  });
});
