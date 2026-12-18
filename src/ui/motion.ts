/**
 * Shared UI timings, in milliseconds. CSS durations that must match one of these read the CSS
 * variable `installMotionTokens` sets (e.g. `--lunge-ms`), so each timing has one source.
 */
export const FEEDBACK_MS = {
  /** Floating damage / heal numbers. */
  floater: 1400,
  /** The banner for an ascension, glyph or counter. */
  banner: 1800,
  /** An attacking unit's or hero's lunge (Unit.module.css `lunge`, HeroView). */
  lunge: 350,
  /** A rule error or other notice. */
  toast: 2600,
  /** The "copied!" note under an image prompt. */
  copied: 1500,
} as const;

/** How long a picked option animates out before the pick is committed (arena hero and draft picks). */
export const PICK_MS = { hero: 650, card: 560 } as const;

/** A long AI combo queues many spotlights; only the latest few are kept. */
export const MAX_QUEUED_SPOTLIGHTS = 4;

/** Never let a stuck spotlight hold up the game for long. */
export const STAGE_IDLE_CAP_MS = 4000;

/** A cubic-bezier easing from its two named control points. */
export interface CurvePoints {
  startX: number;
  startY: number;
  endX: number;
  endY: number;
}

export const easeCurve = ({ startX, startY, endX, endY }: CurvePoints): [number, number, number, number] => [
  startX,
  startY,
  endX,
  endY,
];

/** "Pop" bumps: a gentle overshoot. */
export const EASE_OUT_BACK = easeCurve({ startX: 0.2, startY: 0.8, endX: 0.3, endY: 1 });
/** Quick start, soft landing (sweeps, slides). */
export const EASE_SNAP = easeCurve({ startX: 0.2, startY: 0.8, endX: 0.2, endY: 1 });
/** Overshoots its target a little, then settles (titles that land with weight). */
export const EASE_BOUNCE = easeCurve({ startX: 0.2, startY: 1.3, endX: 0.4, endY: 1 });

/** Publishes the timings CSS needs as custom properties on the document root. */
export function installMotionTokens(root: HTMLElement = document.documentElement): void {
  root.style.setProperty('--lunge-ms', `${FEEDBACK_MS.lunge}ms`);
}

/** Screen changes: into a battle the table zooms in; everywhere else the page slides up a little. */
export const SCREEN_ENTER = {
  battle: { opacity: 0, scale: 1.04 },
  page: { opacity: 0, y: 18 },
} as const;
export const SCREEN_EXIT = {
  battle: { opacity: 0, scale: 0.98, y: 0 },
  page: { opacity: 0, scale: 1, y: -10 },
} as const;
export const SCREEN_TRANSITION = { duration: 0.22, ease: 'easeOut' } as const;
