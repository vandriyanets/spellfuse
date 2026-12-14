import styles from './sprites.module.css';

/** Creatures for the event effects. Drawn facing right; effects mirror them as needed. */
type P = { color?: string };

export const Bat = ({ color = '#3b2b33' }: P) => (
  <svg viewBox="-24 -14 48 28" width="72" height="42" fill={color} aria-hidden>
    <g className={styles.wingL}>
      <path d="M-3 -2 C-10 -12 -18 -10 -23 -4 C-19 -4 -18 0 -15 -1 C-13 2 -9 1 -8 3 C-6 1 -4 1 -3 2 Z" />
    </g>
    <g className={styles.wingR}>
      <path d="M3 -2 C10 -12 18 -10 23 -4 C19 -4 18 0 15 -1 C13 2 9 1 8 3 C6 1 4 1 3 2 Z" />
    </g>
    <ellipse cx="0" cy="1" rx="4.2" ry="5.5" />
    <path d="M-3 -4 L-3.6 -8 L-1.2 -5 Z M3 -4 L3.6 -8 L1.2 -5 Z" />
    <circle cx="-1.4" cy="-2.2" r="0.8" fill="#ffe7a8" />
    <circle cx="1.4" cy="-2.2" r="0.8" fill="#ffe7a8" />
  </svg>
);

export const Spider = ({ color = '#2d2422' }: P) => (
  <svg viewBox="-16 -14 32 28" width="46" height="40" aria-hidden>
    <g className={styles.legs} stroke={color} strokeWidth="1.6" fill="none" strokeLinecap="round">
      <path d="M-3 0 Q-10 -8 -14 -3 M-3 2 Q-11 -2 -15 4 M-3 3 Q-10 4 -13 10 M-2 4 Q-7 8 -9 13" />
      <path d="M3 0 Q10 -8 14 -3 M3 2 Q11 -2 15 4 M3 3 Q10 4 13 10 M2 4 Q7 8 9 13" />
    </g>
    <ellipse cx="0" cy="4" rx="5" ry="6" fill={color} />
    <circle cx="0" cy="-3" r="3.4" fill={color} />
    <circle cx="-1.2" cy="-3.6" r="0.9" fill="#fff6dc" />
    <circle cx="1.2" cy="-3.6" r="0.9" fill="#fff6dc" />
  </svg>
);

export const Butterfly = ({ color = '#e88a3a' }: P) => (
  <svg viewBox="-16 -14 32 28" width="46" height="40" aria-hidden>
    <g className={styles.flutter}>
      <path d="M0 0 C-6 -14 -16 -12 -14 -3 C-13 2 -6 2 0 0 Z" fill={color} />
      <path d="M0 0 C-5 4 -12 10 -8 12 C-4 13 -1 6 0 0 Z" fill={color} opacity="0.85" />
      <path d="M0 0 C6 -14 16 -12 14 -3 C13 2 6 2 0 0 Z" fill={color} />
      <path d="M0 0 C5 4 12 10 8 12 C4 13 1 6 0 0 Z" fill={color} opacity="0.85" />
      <circle cx="-8" cy="-5" r="1.6" fill="#fff4d6" />
      <circle cx="8" cy="-5" r="1.6" fill="#fff4d6" />
    </g>
    <rect x="-0.9" y="-6" width="1.8" height="13" rx="0.9" fill="#3a2a1c" />
  </svg>
);

export const Moth = ({ color = '#d9c8a6' }: P) => (
  <svg viewBox="-14 -10 28 20" width="40" height="28" aria-hidden>
    <g className={styles.flutterFast}>
      <path d="M0 0 C-5 -9 -14 -8 -13 -1 C-12 3 -5 3 0 1 Z" fill={color} />
      <path d="M0 0 C5 -9 14 -8 13 -1 C12 3 5 3 0 1 Z" fill={color} />
    </g>
    <ellipse cx="0" cy="1" rx="1.6" ry="5" fill="#8a7458" />
  </svg>
);

export const Dragonfly = ({ color = '#4fb3c8' }: P) => (
  <svg viewBox="-20 -12 40 24" width="62" height="36" aria-hidden>
    <g
      className={styles.buzz}
      fill="rgb(220 245 255 / 0.65)"
      stroke="rgb(160 210 230 / 0.8)"
      strokeWidth="0.5"
    >
      <ellipse cx="-2" cy="-6" rx="3" ry="8" transform="rotate(-60 -2 -6)" />
      <ellipse cx="-2" cy="6" rx="3" ry="8" transform="rotate(60 -2 6)" />
      <ellipse cx="3" cy="-6" rx="2.6" ry="7" transform="rotate(-70 3 -6)" />
      <ellipse cx="3" cy="6" rx="2.6" ry="7" transform="rotate(70 3 6)" />
    </g>
    <rect x="-18" y="-1" width="20" height="2" rx="1" fill={color} />
    <circle cx="4" cy="0" r="2.6" fill={color} />
    <circle cx="7" cy="0" r="2.2" fill="#2c5c6a" />
  </svg>
);

export const Fish = ({ color = '#f08a3c' }: P) => (
  <svg viewBox="-18 -9 36 18" width="54" height="27" aria-hidden>
    <path className={styles.tail} d="M-9 0 L-17 -7 L-15 0 L-17 7 Z" fill={color} />
    <ellipse cx="0" cy="0" rx="11" ry="6" fill={color} />
    <path d="M-2 -5 Q2 -10 6 -5" fill={color} />
    <path d="M-4 -1 Q2 3 8 -1" stroke="#fff3e0" strokeWidth="1.2" fill="none" opacity="0.6" />
    <circle cx="6" cy="-1.5" r="1.3" fill="#2a1c10" />
  </svg>
);

export const Mouse = ({ color = '#8e7a68' }: P) => (
  <svg viewBox="-20 -10 40 20" width="56" height="28" aria-hidden>
    <path d="M-10 3 Q-16 4 -19 -1" stroke={color} strokeWidth="1.4" fill="none" strokeLinecap="round" />
    <g className={styles.scamper}>
      <ellipse cx="-1" cy="2" rx="10" ry="6" fill={color} />
      <path d="M7 0 Q13 1 14 4 Q9 6 6 5 Z" fill={color} />
      <circle cx="5" cy="-3" r="3.2" fill={color} />
      <circle cx="5" cy="-3" r="1.8" fill="#e9b8a8" />
      <circle cx="11" cy="1.6" r="0.9" fill="#2a1c10" />
      <circle cx="14" cy="3.6" r="0.9" fill="#d97a7a" />
    </g>
  </svg>
);
