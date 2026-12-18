import { SPRITE_COLORS } from '../../../styles/palette';
import styles from './sprites.module.css';

/** Creatures for the event effects. Drawn facing right; effects mirror them as needed. */
type SpriteProps = { color?: string };

export const Bat = ({ color = SPRITE_COLORS.bat }: SpriteProps) => (
  <svg viewBox="-24 -14 48 28" width="72" height="42" fill={color} aria-hidden>
    <g className={styles.wingL}>
      <path d="M-3 -2 C-10 -12 -18 -10 -23 -4 C-19 -4 -18 0 -15 -1 C-13 2 -9 1 -8 3 C-6 1 -4 1 -3 2 Z" />
    </g>
    <g className={styles.wingR}>
      <path d="M3 -2 C10 -12 18 -10 23 -4 C19 -4 18 0 15 -1 C13 2 9 1 8 3 C6 1 4 1 3 2 Z" />
    </g>
    <ellipse cx="0" cy="1" rx="4.2" ry="5.5" />
    <path d="M-3 -4 L-3.6 -8 L-1.2 -5 Z M3 -4 L3.6 -8 L1.2 -5 Z" />
    <circle cx="-1.4" cy="-2.2" r="0.8" fill={SPRITE_COLORS.batEye} />
    <circle cx="1.4" cy="-2.2" r="0.8" fill={SPRITE_COLORS.batEye} />
  </svg>
);

export const Spider = ({ color = SPRITE_COLORS.spider }: SpriteProps) => (
  <svg viewBox="-16 -14 32 28" width="46" height="40" aria-hidden>
    <g className={styles.legs} stroke={color} strokeWidth="1.6" fill="none" strokeLinecap="round">
      <path d="M-3 0 Q-10 -8 -14 -3 M-3 2 Q-11 -2 -15 4 M-3 3 Q-10 4 -13 10 M-2 4 Q-7 8 -9 13" />
      <path d="M3 0 Q10 -8 14 -3 M3 2 Q11 -2 15 4 M3 3 Q10 4 13 10 M2 4 Q7 8 9 13" />
    </g>
    <ellipse cx="0" cy="4" rx="5" ry="6" fill={color} />
    <circle cx="0" cy="-3" r="3.4" fill={color} />
    <circle cx="-1.2" cy="-3.6" r="0.9" fill={SPRITE_COLORS.spiderEye} />
    <circle cx="1.2" cy="-3.6" r="0.9" fill={SPRITE_COLORS.spiderEye} />
  </svg>
);

export const Butterfly = ({ color = SPRITE_COLORS.butterfly }: SpriteProps) => (
  <svg viewBox="-16 -14 32 28" width="46" height="40" aria-hidden>
    <g className={styles.flutter}>
      <path d="M0 0 C-6 -14 -16 -12 -14 -3 C-13 2 -6 2 0 0 Z" fill={color} />
      <path d="M0 0 C-5 4 -12 10 -8 12 C-4 13 -1 6 0 0 Z" fill={color} opacity="0.85" />
      <path d="M0 0 C6 -14 16 -12 14 -3 C13 2 6 2 0 0 Z" fill={color} />
      <path d="M0 0 C5 4 12 10 8 12 C4 13 1 6 0 0 Z" fill={color} opacity="0.85" />
      <circle cx="-8" cy="-5" r="1.6" fill={SPRITE_COLORS.butterflySpot} />
      <circle cx="8" cy="-5" r="1.6" fill={SPRITE_COLORS.butterflySpot} />
    </g>
    <rect x="-0.9" y="-6" width="1.8" height="13" rx="0.9" fill={SPRITE_COLORS.butterflyBody} />
  </svg>
);

export const Moth = ({ color = SPRITE_COLORS.moth }: SpriteProps) => (
  <svg viewBox="-14 -10 28 20" width="40" height="28" aria-hidden>
    <g className={styles.flutterFast}>
      <path d="M0 0 C-5 -9 -14 -8 -13 -1 C-12 3 -5 3 0 1 Z" fill={color} />
      <path d="M0 0 C5 -9 14 -8 13 -1 C12 3 5 3 0 1 Z" fill={color} />
    </g>
    <ellipse cx="0" cy="1" rx="1.6" ry="5" fill={SPRITE_COLORS.mothBody} />
  </svg>
);

export const Dragonfly = ({ color = SPRITE_COLORS.dragonfly }: SpriteProps) => (
  <svg viewBox="-20 -12 40 24" width="62" height="36" aria-hidden>
    <g
      className={styles.buzz}
      fill={SPRITE_COLORS.dragonflyWing}
      stroke={SPRITE_COLORS.dragonflyWingEdge}
      strokeWidth="0.5"
    >
      <ellipse cx="-2" cy="-6" rx="3" ry="8" transform="rotate(-60 -2 -6)" />
      <ellipse cx="-2" cy="6" rx="3" ry="8" transform="rotate(60 -2 6)" />
      <ellipse cx="3" cy="-6" rx="2.6" ry="7" transform="rotate(-70 3 -6)" />
      <ellipse cx="3" cy="6" rx="2.6" ry="7" transform="rotate(70 3 6)" />
    </g>
    <rect x="-18" y="-1" width="20" height="2" rx="1" fill={color} />
    <circle cx="4" cy="0" r="2.6" fill={color} />
    <circle cx="7" cy="0" r="2.2" fill={SPRITE_COLORS.dragonflyEye} />
  </svg>
);

export const Fish = ({ color = SPRITE_COLORS.fish }: SpriteProps) => (
  <svg viewBox="-18 -9 36 18" width="54" height="27" aria-hidden>
    <path className={styles.tail} d="M-9 0 L-17 -7 L-15 0 L-17 7 Z" fill={color} />
    <ellipse cx="0" cy="0" rx="11" ry="6" fill={color} />
    <path d="M-2 -5 Q2 -10 6 -5" fill={color} />
    <path
      d="M-4 -1 Q2 3 8 -1"
      stroke={SPRITE_COLORS.fishStripe}
      strokeWidth="1.2"
      fill="none"
      opacity="0.6"
    />
    <circle cx="6" cy="-1.5" r="1.3" fill={SPRITE_COLORS.fishEye} />
  </svg>
);

export const Mouse = ({ color = SPRITE_COLORS.mouse }: SpriteProps) => (
  <svg viewBox="-20 -10 40 20" width="56" height="28" aria-hidden>
    <path d="M-10 3 Q-16 4 -19 -1" stroke={color} strokeWidth="1.4" fill="none" strokeLinecap="round" />
    <g className={styles.scamper}>
      <ellipse cx="-1" cy="2" rx="10" ry="6" fill={color} />
      <path d="M7 0 Q13 1 14 4 Q9 6 6 5 Z" fill={color} />
      <circle cx="5" cy="-3" r="3.2" fill={color} />
      <circle cx="5" cy="-3" r="1.8" fill={SPRITE_COLORS.mouseEar} />
      <circle cx="11" cy="1.6" r="0.9" fill={SPRITE_COLORS.mouseEye} />
      <circle cx="14" cy="3.6" r="0.9" fill={SPRITE_COLORS.mouseNose} />
    </g>
  </svg>
);
