import { type RefObject, useEffect, useRef } from 'react';

/**
 * Gives an element a short "boing" when `value` changes (not on first render): it swells,
 * then settles. Health dropping flashes darker, a gain flashes brighter.
 */
export function useBump<T extends HTMLElement>(ref: RefObject<T | null>, value: number) {
  const prev = useRef(value);
  useEffect(() => {
    const before = prev.current;
    prev.current = value;
    const el = ref.current;
    if (before === value || !el?.animate || document.documentElement.dataset.motion === 'off') return;
    const flash = value < before ? 'brightness(0.7)' : 'brightness(1.5)';
    el.animate(
      [
        { scale: 1, filter: 'none' },
        { scale: 1.45, filter: flash, offset: 0.35 },
        { scale: 1, filter: 'none' },
      ],
      { duration: 420, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)' },
    );
  }, [ref, value]);
}
