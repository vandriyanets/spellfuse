import { useEffect, useState } from 'react';
import type { ArtEntry } from '../../../content/prompts';
import { artUrl } from '../../components/card/CardArt';

const status = new Map<string, boolean>();

/** Probes which image files exist (once per session). Returns true / false / undefined (still checking). */
export function useArtStatus(entries: ArtEntry[]) {
  const [, force] = useState(0);
  useEffect(() => {
    let alive = true;
    for (const e of entries) {
      if (status.has(e.image)) continue;
      const img = new Image();
      const done = (ok: boolean) => {
        status.set(e.image, ok);
        if (alive) force((n) => n + 1);
      };
      img.onload = () => done(true);
      img.onerror = () => done(false);
      img.src = artUrl(e.image);
    }
    return () => {
      alive = false;
    };
  }, [entries]);
  return (image: string) => status.get(image);
}
