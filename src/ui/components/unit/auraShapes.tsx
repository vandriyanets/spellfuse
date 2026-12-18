import { useId } from 'react';
import { HEART, STEEL } from '../../styles/palette';
import styles from './auraShapes.module.css';

/** SVG paths are measured as 100 units long, so CSS dash animations work in percent. */
const PATH_LENGTH = 100;
/** Rivets around the shield's rim (viewBox units). */
const RIVETS = [
  { x: 12, y: 19 },
  { x: 88, y: 19 },
  { x: 50, y: 8 },
  { x: 24, y: 74 },
  { x: 76, y: 74 },
];
/** Each gust starts 0.37 s after the one to its left; every other gust is 0.35 s slower. */
const GUST = { staggerSeconds: 0.37, seconds: 0.9, slowerSeconds: 0.35 } as const;
const WIND_LINES = [
  'M14 -10 Q4 35 16 60 T10 112',
  'M42 -10 Q32 30 45 58 T38 112',
  'M72 -10 Q62 40 75 66 T68 112',
  'M92 -10 Q84 25 95 50 T90 112',
];

/** Guardian: a riveted steel heater shield standing behind the unit, with a light sweeping over it. */
export function SteelShield() {
  const id = useId().replace(/:/g, '');
  const outline = 'M50 3 L95 15 Q97 66 50 117 Q3 66 5 15 Z';
  return (
    <svg className={styles.shield} viewBox="0 0 100 120" preserveAspectRatio="none" aria-hidden>
      <defs>
        <linearGradient id={`steel${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={STEEL.highlight} />
          <stop offset="0.45" stopColor={STEEL.mid} />
          <stop offset="0.55" stopColor={STEEL.midLight} />
          <stop offset="1" stopColor={STEEL.shadow} />
        </linearGradient>
        <linearGradient id={`sheen${id}`} x1="0" x2="1">
          <stop offset="0" stopColor={STEEL.shine} stopOpacity="0" />
          <stop offset="0.5" stopColor={STEEL.shine} stopOpacity="0.85" />
          <stop offset="1" stopColor={STEEL.shine} stopOpacity="0" />
        </linearGradient>
        <clipPath id={`clip${id}`}>
          <path d={outline} />
        </clipPath>
      </defs>
      <path d={outline} fill={`url(#steel${id})`} stroke={STEEL.rim} strokeWidth="3" />
      <path
        d="M50 11 L87 21 Q88 64 50 107 Q12 64 13 21 Z"
        fill="none"
        stroke={STEEL.bevel}
        strokeWidth="1.6"
        opacity="0.7"
      />
      {RIVETS.map(({ x, y }) => (
        <circle
          key={`${x}-${y}`}
          cx={x}
          cy={y}
          r="2.3"
          fill={STEEL.rivet}
          stroke={STEEL.rivetRim}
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
  return (
    <svg className={styles.wind} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
      {WIND_LINES.map((path, gust) => (
        <path
          key={path}
          d={path}
          pathLength={PATH_LENGTH}
          className={styles.gust}
          style={{
            animationDelay: `${gust * -GUST.staggerSeconds}s`,
            animationDuration: `${GUST.seconds + (gust % 2) * GUST.slowerSeconds}s`,
          }}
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
          <stop offset="0" stopColor={HEART.core} />
          <stop offset="0.55" stopColor={HEART.mid} />
          <stop offset="1" stopColor={HEART.edge} />
        </radialGradient>
      </defs>
      <path
        d="M50 88 C20 66 2 48 2 27 C2 12 14 2 28 2 C38 2 46 8 50 17 C54 8 62 2 72 2 C86 2 98 12 98 27 C98 48 80 66 50 88 Z"
        fill={`url(#heart${id})`}
        stroke={HEART.rim}
        strokeWidth="2"
        strokeOpacity="0.7"
      />
    </svg>
  );
}
