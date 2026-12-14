import { useEffect, useRef, useState } from 'react';
import { playCue } from '../../../audio/engine';
import { reducedMotion, useStore } from '../../store';

/**
 * Picking with a beat: marks the choice so it can animate out, then commits it.
 * With reduced motion the choice commits at once. Later clicks are ignored until then.
 */
export function useTake(commit: (index: number) => void, ms: number) {
  const still = useStore((s) => reducedMotion(s.settings));
  const [taking, setTaking] = useState<number | null>(null);
  const busy = useRef(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const take = (index: number) => {
    if (busy.current) return;
    playCue('ui.pick');
    if (still) return commit(index);
    busy.current = true;
    setTaking(index);
    timer.current = window.setTimeout(() => {
      busy.current = false;
      setTaking(null);
      commit(index);
    }, ms);
  };
  return { taking, take };
}

/** Number keys 1..count pick the matching option. */
export function usePickKeys(count: number, take: (index: number) => void) {
  const latest = useRef(take);
  latest.current = take;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
      const i = Number(e.key) - 1;
      if (Number.isInteger(i) && i >= 0 && i < count) latest.current(i);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [count]);
}
