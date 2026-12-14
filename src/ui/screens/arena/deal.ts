import type { Variants } from 'motion/react';

/** Where the picked card flies to (the deck tray), relative to its slot. */
export type Deal = { i: number; x: number; y: number };

export const DEAL: Variants = {
  hidden: ({ i }: Deal) => ({ opacity: 0, y: 110, rotate: (i - 1) * 7, scale: 0.85 }),
  shown: ({ i }: Deal) => ({
    opacity: 1,
    y: 0,
    x: 0,
    rotate: 0,
    scale: 1,
    transition: { type: 'spring', stiffness: 210, damping: 21, delay: 0.05 + i * 0.08 },
  }),
  taken: ({ x, y }: Deal) => ({
    x: [0, 0, x],
    y: [0, -26, y],
    scale: [1, 1.08, 0.2],
    rotate: [0, 0, 8],
    opacity: [1, 1, 0],
    transition: { duration: 0.55, times: [0, 0.3, 1], ease: 'easeInOut' },
  }),
  passed: { opacity: 0, y: 70, scale: 0.9, transition: { duration: 0.28, ease: 'easeIn' } },
};
