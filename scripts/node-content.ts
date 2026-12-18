import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

export const PUBLIC_DIR = join(process.cwd(), 'public');
export const CONTENT_DIR = join(process.cwd(), 'content');
const EXTS = ['png', 'webp', 'jpg', 'jpeg'];

/** Finds the image for an entry, also accepting other common extensions. */
export function findImage(image: string): { exact: boolean; found?: string } {
  if (existsSync(join(PUBLIC_DIR, image))) {
    return { exact: true, found: image };
  }
  const base = image.replace(/\.[a-z]+$/, '');
  for (const ext of EXTS) {
    const alt = `${base}.${ext}`;
    if (existsSync(join(PUBLIC_DIR, alt))) {
      return { exact: false, found: alt };
    }
  }
  return { exact: false };
}

/** Every per-card JSON file (cards and tokens), keyed by card id. */
export function cardFiles(): Map<string, string> {
  const out = new Map<string, string>();
  const add = (dir: string) => {
    for (const file of readdirSync(dir)) {
      if (file.endsWith('.json')) {
        out.set(file.replace(/\.json$/, ''), join(dir, file));
      }
    }
  };
  const cards = join(CONTENT_DIR, 'cards');
  for (const folder of readdirSync(cards, { withFileTypes: true })) {
    if (folder.isDirectory()) {
      add(join(cards, folder.name));
    }
  }
  add(join(CONTENT_DIR, 'tokens'));
  return out;
}
