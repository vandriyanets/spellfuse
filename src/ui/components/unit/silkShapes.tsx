import { toRadians } from '../../units';
import styles from './silkShapes.module.css';

/** SVG paths are measured as 100 units long, so CSS dash animations work in percent. */
const PATH_LENGTH = 100;
/** Each thread's shimmer starts 1.1 s after the one above it. */
const THREAD_STAGGER_SECONDS = 1.1;
const SILK_THREADS = [
  'M-8 20 C30 2 70 38 108 14',
  'M-8 48 C28 30 72 70 108 44',
  'M-8 78 C34 58 66 100 108 74',
  'M-6 104 C30 90 70 118 106 98',
];

/** The cobweb in the top-right corner (viewBox units): spokes fan out, rings sag between them. */
const WEB = {
  cornerX: 100,
  spokes: 6,
  spokeStepDeg: 18,
  spokeLength: 46,
  rings: { inner: 14, middle: 26, outer: 38 },
  /** Between two spokes a ring sags toward the corner: its control point sits a little back and in. */
  sagRadians: 0.16,
  sagDepth: 0.86,
  decimals: 1,
} as const;

const SPOKE_ANGLES = Array.from({ length: WEB.spokes }, (_, spoke) => toRadians(spoke * WEB.spokeStepDeg));

/** A point at `radius` from the corner, `angle` radians below the top edge. */
const webPoint = (angle: number, radius: number): string =>
  `${(WEB.cornerX - Math.cos(angle) * radius).toFixed(WEB.decimals)} ${(Math.sin(angle) * radius).toFixed(WEB.decimals)}`;

function webRing(radius: number): string {
  return SPOKE_ANGLES.map((angle, spoke) => {
    if (!spoke) {
      return `M${webPoint(angle, radius)}`;
    }
    const sag = webPoint(angle - WEB.sagRadians, radius * WEB.sagDepth);
    return `Q${sag} ${webPoint(angle, radius)}`;
  }).join(' ');
}

/**
 * Cocoon: pale silk threads wound around the unit, drawn behind it (KeywordAura), with a slow
 * shimmer running along them. They peek out past the card's edges like a half-spun cocoon.
 */
export function SilkWrap() {
  return (
    <svg className={styles.wrap} viewBox="0 0 100 120" preserveAspectRatio="none" aria-hidden>
      {SILK_THREADS.map((path, thread) => (
        <g key={path}>
          <path d={path} className={styles.thread} />
          <path
            d={path}
            pathLength={PATH_LENGTH}
            className={styles.glint}
            style={{ animationDelay: `${thread * -THREAD_STAGGER_SECONDS}s` }}
          />
        </g>
      ))}
    </svg>
  );
}

/** Web: a cobweb strung across the top corner of the art (KeywordOverlay), catching the light. */
export function CornerWeb() {
  const spokes = SPOKE_ANGLES.map((angle) => `M${WEB.cornerX} 0 L${webPoint(angle, WEB.spokeLength)}`);
  return (
    <svg className={styles.web} viewBox="0 0 100 100" preserveAspectRatio="xMaxYMin meet" aria-hidden>
      {spokes.map((path) => (
        <path key={path} d={path} />
      ))}
      {Object.values(WEB.rings).map((radius) => (
        <path key={radius} d={webRing(radius)} />
      ))}
    </svg>
  );
}
