import { useId } from 'react';
import styles from './auraShapes.module.css';

/** Guardian: a riveted steel heater shield standing behind the unit, with a light sweeping over it. */
export function SteelShield() {
  const id = useId().replace(/:/g, '');
  const outline = 'M50 3 L95 15 Q97 66 50 117 Q3 66 5 15 Z';
  return (
    <svg className={styles.shield} viewBox="0 0 100 120" preserveAspectRatio="none" aria-hidden>
      <defs>
        <linearGradient id={`steel${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f2f5f8" />
          <stop offset="0.45" stopColor="#a6afb9" />
          <stop offset="0.55" stopColor="#c7ced6" />
          <stop offset="1" stopColor="#5b646e" />
        </linearGradient>
        <linearGradient id={`sheen${id}`} x1="0" x2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.85" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <clipPath id={`clip${id}`}>
          <path d={outline} />
        </clipPath>
      </defs>
      <path d={outline} fill={`url(#steel${id})`} stroke="#3e464f" strokeWidth="3" />
      <path
        d="M50 11 L87 21 Q88 64 50 107 Q12 64 13 21 Z"
        fill="none"
        stroke="#eef2f6"
        strokeWidth="1.6"
        opacity="0.7"
      />
      {[
        [12, 19],
        [88, 19],
        [50, 8],
        [24, 74],
        [76, 74],
      ].map(([cx, cy]) => (
        <circle
          key={`${cx}-${cy}`}
          cx={cx}
          cy={cy}
          r="2.3"
          fill="#e8ecf0"
          stroke="#4a525b"
          strokeWidth="0.8"
        />
      ))}
      <g clipPath={`url(#clip${id})`}>
        <rect className={styles.sheen} x="-60" y="0" width="40" height="120" fill={`url(#sheen${id})`} />
      </g>
    </svg>
  );
}

/** Swift: swooshes of wind rushing over the card (drawn in front of the art, see KeywordOverlay). */
export function WindStreaks() {
  const lines = [
    'M14 -10 Q4 35 16 60 T10 112',
    'M42 -10 Q32 30 45 58 T38 112',
    'M72 -10 Q62 40 75 66 T68 112',
    'M92 -10 Q84 25 95 50 T90 112',
  ];
  return (
    <svg className={styles.wind} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
      {lines.map((d, i) => (
        <path
          key={d}
          d={d}
          pathLength={100}
          className={styles.gust}
          style={{ animationDelay: `${i * -0.37}s`, animationDuration: `${0.9 + (i % 2) * 0.35}s` }}
        />
      ))}
    </svg>
  );
}

/** Ranged: sight brackets in the card's corners, closing in and opening again. */
export function SightBrackets() {
  return (
    <svg className={styles.sight} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
      <path d="M4 22 V4 H22 M78 4 H96 V22 M96 78 V96 H78 M22 96 H4 V78" />
      <circle cx="50" cy="50" r="3" />
    </svg>
  );
}

/** Lifebond: a warm heart beating behind the unit. */
export function Heartbeat() {
  const id = useId().replace(/:/g, '');
  return (
    <svg className={styles.heart} viewBox="0 0 100 92" preserveAspectRatio="none" aria-hidden>
      <defs>
        <radialGradient id={`heart${id}`} cx="0.5" cy="0.4" r="0.65">
          <stop offset="0" stopColor="#ffd1dc" />
          <stop offset="0.55" stopColor="#e2577e" />
          <stop offset="1" stopColor="#a52a52" />
        </radialGradient>
      </defs>
      <path
        d="M50 88 C20 66 2 48 2 27 C2 12 14 2 28 2 C38 2 46 8 50 17 C54 8 62 2 72 2 C86 2 98 12 98 27 C98 48 80 66 50 88 Z"
        fill={`url(#heart${id})`}
        stroke="#fff0f3"
        strokeWidth="2"
        strokeOpacity="0.7"
      />
    </svg>
  );
}
