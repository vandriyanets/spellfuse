import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import enRules from '../i18n/locales/en/rules.json';
import enUi from '../i18n/locales/en/ui.json';

/**
 * Every `t('key', { … })` call with a literal key and a literal options object must pass each
 * `{{placeholder}}` its English text uses; a missing one shows up raw in the game.
 */
const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const SOURCE = /\.(ts|tsx)$/;
const CALL = /\b(t|tUi|tRules|translate)\(\s*'([\w.:-]+)'\s*,\s*\{([^{}]*)\}/g;
const PLACEHOLDER = /\{\{(\w+)\}\}/g;
/** i18next options that are not placeholders. */
const OPTIONS = new Set(['context', 'defaultValue', 'ns', 'count']);

type Tree = { [key: string]: string | Tree };

function lookup(tree: Tree, path: string): string[] {
  const parts = path.split('.');
  const leaf = parts.pop() ?? '';
  let node: Tree | string | undefined = tree;
  for (const part of parts) {
    node = typeof node === 'object' ? node[part] : undefined;
  }
  if (typeof node !== 'object') {
    return [];
  }
  // The key itself and its plural or context variants (key_one, key_acc…).
  return Object.entries(node)
    .filter(([key, value]) => (key === leaf || key.startsWith(`${leaf}_`)) && typeof value === 'string')
    .map(([, value]) => String(value));
}

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      return sourceFiles(path);
    }
    return SOURCE.test(entry.name) && !entry.name.endsWith('.test.ts') ? [path] : [];
  });
}

const passedKeys = (options: string): Set<string> =>
  new Set(options.split(',').map((part) => part.trim().split(/[:\s]/)[0] ?? ''));

/** The placeholders a call's English text needs but its options object doesn't pass. */
function missingPlaceholders(caller: string, rawKey: string, options: string): string[] {
  const rulesNamespace = rawKey.startsWith('rules:') || caller === 'tRules';
  const key = rawKey.replace(/^(rules|ui):/, '');
  // JSON imports are typed by their exact shape; both locale files are trees of strings.
  const texts = lookup((rulesNamespace ? enRules : enUi) as Tree, key);
  const passed = passedKeys(options);
  return texts
    .flatMap((text) => [...text.matchAll(PLACEHOLDER)].map(([, name]) => name ?? ''))
    .filter((name) => name && !OPTIONS.has(name) && !passed.has(name));
}

describe('i18n placeholders', () => {
  it('passes every placeholder the English text needs', () => {
    const missing: string[] = [];
    for (const file of ['src', 'scripts'].flatMap((dir) => sourceFiles(join(ROOT, dir)))) {
      for (const [, caller, rawKey, options] of readFileSync(file, 'utf8').matchAll(CALL)) {
        if (!caller || !rawKey || options === undefined || options.includes('...')) {
          continue;
        }
        for (const name of missingPlaceholders(caller, rawKey, options)) {
          missing.push(`${relative(ROOT, file)}: ${rawKey} needs {{${name}}}`);
        }
      }
    }
    expect([...new Set(missing)]).toEqual([]);
  });
});
