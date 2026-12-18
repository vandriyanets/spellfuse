import type { Variants } from 'motion/react';

/** The option's slot, and where the picked card flies to (the deck tray), relative to that slot. */
export type Deal = { slot: number; x: number; y: number };

/** The cards fan out around the middle slot, each tilted a little further and dealt a beat later. */
const FAN = { tiltDeg: 7, firstDelay: 0.05, stagger: 0.08 } as const;
/** The picked card hops up and swells, then shrinks into the tray with a little spin. */
const FLY = { hopPx: -26, swellScale: 1.08, landScale: 0.2, spinDeg: 8, hopAt: 0.3, seconds: 0.55 } as const;

export const DEAL: Variants = {
  hidden: ({ slot }: Deal) => ({ opacity: 0, y: 110, rotate: (slot - 1) * FAN.tiltDeg, scale: 0.85 }),
  shown: ({ slot }: Deal) => ({
    opacity: 1,
    y: 0,
    x: 0,
    rotate: 0,
    scale: 1,
    transition: { type: 'spring', stiffness: 210, damping: 21, delay: FAN.firstDelay + slot * FAN.stagger },
  }),
  taken: ({ x, y }: Deal) => ({
    x: [0, 0, x],
    y: [0, FLY.hopPx, y],
    scale: [1, FLY.swellScale, FLY.landScale],
    rotate: [0, 0, FLY.spinDeg],
    opacity: [1, 1, 0],
    transition: { duration: FLY.seconds, times: [0, FLY.hopAt, 1], ease: 'easeInOut' },
  }),
  passed: { opacity: 0, y: 70, scale: 0.9, transition: { duration: 0.28, ease: 'easeIn' } },
};
