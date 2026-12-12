import { existsSync } from 'node:fs';
import { join } from 'node:path';

export const PUBLIC_DIR = join(process.cwd(), 'public');
const EXTS = ['png', 'webp', 'jpg', 'jpeg'];

/** Finds the image for an entry, also accepting other common extensions. */
export function findImage(image: string): { exact: boolean; found?: string } {
  if (existsSync(join(PUBLIC_DIR, image))) return { exact: true, found: image };
  const base = image.replace(/\.[a-z]+$/, '');
  for (const ext of EXTS) {
    const alt = `${base}.${ext}`;
    if (existsSync(join(PUBLIC_DIR, alt))) return { exact: false, found: alt };
  }
  return { exact: false };
}
