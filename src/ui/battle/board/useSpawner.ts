import { useCallback, useEffect, useState } from 'react';
import type { AmbientSpec } from '../../../content/schema';
import { burstDelays, nextPause } from './schedule';
import { boardBus } from './signals';

export interface Spawn {
  id: number;
}

let seq = 0;

/**
 * Runs one event effect: after a random pause one appears (sometimes a few in a row), and
 * the game can set it off at once (spec.on). At most `maxAlive` are on screen; each calls
 * `done` when its run is over. Nothing appears while the tab is hidden.
 */
export function useSpawner(spec: AmbientSpec, maxAlive = 3) {
  const [alive, setAlive] = useState<Spawn[]>([]);
  const spawn = useCallback(
    () => setAlive((a) => (a.length >= maxAlive ? a : [...a, { id: ++seq }])),
    [maxAlive],
  );
  const done = useCallback((id: number) => setAlive((a) => a.filter((s) => s.id !== id)), []);

  useEffect(() => {
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const later = (ms: number, fn: () => void) => {
      const t = setTimeout(() => {
        timers.delete(t);
        fn();
      }, ms);
      timers.add(t);
    };
    const group = (chance?: number) => {
      spawn();
      for (const ms of burstDelays(Math.random, chance)) later(ms, spawn);
    };
    const every = spec.every ?? [10, 30];
    const loop = () =>
      later(nextPause(Math.random, every), () => {
        if (!document.hidden) group(spec.burst);
        loop();
      });
    loop();
    // Set off by the game: a whole flurry, not just one.
    const off = boardBus.listen((s) => {
      if (spec.on?.includes(s) && !document.hidden) group(0.9);
    });
    return () => {
      off();
      for (const t of timers) clearTimeout(t);
    };
  }, [spec, spawn]);

  return { alive, done };
}
