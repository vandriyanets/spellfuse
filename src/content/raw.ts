import artStyle from '../../content/art-style.json';
import boards from '../../content/boards.json';
import decks from '../../content/decks.json';
import elements from '../../content/elements.json';
import heroes from '../../content/heroes.json';
import menu from '../../content/menu.json';
import rules from '../../content/rules.json';
import seasons from '../../content/seasons.json';

/** File path (e.g. /content/cards/fire/fire-ember-newt.json) → parsed JSON. */
export type ContentFiles = Record<string, unknown>;

export interface RawContent {
  cards: ContentFiles;
  tokens: ContentFiles;
  heroes: unknown;
  elements: unknown;
  rules: unknown;
  decks: unknown;
  artStyle: unknown;
  boards: unknown;
  menu: unknown;
  seasons: unknown;
}

/** Vite, Vitest and the AI worker: Vite inlines the files at build time. */
function viteFiles(): Pick<RawContent, 'cards' | 'tokens'> | null {
  try {
    return {
      cards: import.meta.glob('/content/cards/*/*.json', { eager: true, import: 'default' }),
      tokens: import.meta.glob('/content/tokens/*.json', { eager: true, import: 'default' }),
    };
  } catch {
    return null; // plain Node (tsx scripts): import.meta.glob is a Vite-only macro
  }
}

/** Node scripts: read the folders directly (no static node:fs import, so browser bundles stay clean). */
function nodeFiles(): Pick<RawContent, 'cards' | 'tokens'> {
  const proc = (globalThis as { process?: { getBuiltinModule?: (id: string) => unknown } }).process;
  const fileSystem = proc?.getBuiltinModule?.('node:fs') as typeof import('node:fs') | undefined;
  if (!fileSystem) {
    throw new Error('Cannot load content/: no bundler and no Node file system');
  }
  const root = new URL('../../content/', import.meta.url);
  const readDir = (relativeDir: string): ContentFiles => {
    const dir = new URL(`${relativeDir}/`, root);
    const files: ContentFiles = {};
    const jsonNames = fileSystem
      .readdirSync(dir)
      .filter((fileName) => fileName.endsWith('.json'))
      .sort();
    for (const fileName of jsonNames) {
      const text = fileSystem.readFileSync(new URL(fileName, dir), 'utf8');
      files[`/content/${relativeDir}/${fileName}`] = JSON.parse(text);
    }
    return files;
  };
  const cardDirs = fileSystem
    .readdirSync(new URL('cards/', root), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  return {
    cards: Object.assign({}, ...cardDirs.map((dir) => readDir(`cards/${dir}`))),
    tokens: readDir('tokens'),
  };
}

export function loadRawContent(): RawContent {
  return { ...(viteFiles() ?? nodeFiles()), heroes, elements, rules, decks, artStyle, boards, menu, seasons };
}
