import { useEffect, useRef, useState } from 'react';
import { playCue } from '../../../audio/engine';
import { reducedMotion, useStore } from '../../store';

/**
 * Picking with a beat: marks the choice so it can animate out, then commits it.
 * With reduced motion the choice commits at once. Later clicks are ignored until then.
 */
export function useTake(commit: (index: number) => void, ms: number) {
  const still = useStore((state) => reducedMotion(state.settings));
  const [taking, setTaking] = useState<number | null>(null);
  const busy = useRef(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const take = (index: number) => {
    if (busy.current) {
      return;
    }
    playCue('ui.pick');
    if (still) {
      return commit(index);
    }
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
  useEffect(() => {
    latest.current = take;
  });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat || event.altKey || event.ctrlKey || event.metaKey) {
        return;
      }
      const option = Number(event.key) - 1;
      if (Number.isInteger(option) && option >= 0 && option < count) {
        latest.current(option);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [count]);
}

/** The animation state of option `index`: dealt while nothing is picked, then `picked` or `passed`. */
export function optionState<Picked extends string>(
  taking: number | null,
  index: number,
  picked: Picked,
): 'shown' | 'passed' | Picked {
  if (taking === null) {
    return 'shown';
  }
  return taking === index ? picked : 'passed';
}
