import { useCallback, useEffect, useState } from 'react';
import type { AmbientSpec } from '../../../content/schema';
import { burstDelays, nextPause } from './schedule';
import { boardBus } from './signals';

export interface Spawn {
  id: number;
}

let seq = 0;

/** Without `every`, an effect appears every 10–30 seconds. */
const DEFAULT_EVERY_SECONDS = { min: 10, max: 30 } as const;
/** A game moment sets off a whole flurry, not just one. */
const FLURRY_CHANCE = 0.9;
const DEFAULT_MAX_ALIVE = 3;

/**
 * Runs one event effect: after a random pause one appears (sometimes a few in a row), and
 * the game can set it off at once (spec.on). At most `maxAlive` are on screen; each calls
 * `done` when its run is over. Nothing appears while the tab is hidden.
 */
export function useSpawner(spec: AmbientSpec, maxAlive = DEFAULT_MAX_ALIVE) {
  const [alive, setAlive] = useState<Spawn[]>([]);
  const spawn = useCallback(
    () => setAlive((spawns) => (spawns.length >= maxAlive ? spawns : [...spawns, { id: ++seq }])),
    [maxAlive],
  );
  const done = useCallback((id: number) => setAlive((spawns) => spawns.filter((each) => each.id !== id)), []);

  useEffect(() => {
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const later = (ms: number, callback: () => void) => {
      const timer = setTimeout(() => {
        timers.delete(timer);
        callback();
      }, ms);
      timers.add(timer);
    };
    const group = (chance?: number) => {
      spawn();
      for (const ms of burstDelays(Math.random, chance)) {
        later(ms, spawn);
      }
    };
    const every = spec.every ?? [DEFAULT_EVERY_SECONDS.min, DEFAULT_EVERY_SECONDS.max];
    const loop = () =>
      later(nextPause(Math.random, every), () => {
        if (!document.hidden) {
          group(spec.burst);
        }
        loop();
      });
    loop();
    // Set off by the game: a whole flurry, not just one.
    const off = boardBus.listen((signal) => {
      if (spec.on?.includes(signal) && !document.hidden) {
        group(FLURRY_CHANCE);
      }
    });
    return () => {
      off();
      for (const timer of timers) {
        clearTimeout(timer);
      }
    };
  }, [spec, spawn]);

  return { alive, done };
}
