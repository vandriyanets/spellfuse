import styles from './silkShapes.module.css';

/**
 * Cocoon: pale silk threads wound around the unit, drawn behind it (KeywordAura), with a slow
 * shimmer running along them. They peek out past the card's edges like a half-spun cocoon.
 */
export function SilkWrap() {
  const threads = [
    'M-8 20 C30 2 70 38 108 14',
    'M-8 48 C28 30 72 70 108 44',
    'M-8 78 C34 58 66 100 108 74',
    'M-6 104 C30 90 70 118 106 98',
  ];
  return (
    <svg className={styles.wrap} viewBox="0 0 100 120" preserveAspectRatio="none" aria-hidden>
      {threads.map((d, i) => (
        <g key={d}>
          <path d={d} className={styles.thread} />
          <path d={d} pathLength={100} className={styles.glint} style={{ animationDelay: `${i * -1.1}s` }} />
        </g>
      ))}
    </svg>
  );
}

/** Web: a cobweb strung across the top corner of the art (KeywordOverlay), catching the light. */
export function CornerWeb() {
  const spokes = [0, 18, 36, 54, 72, 90].map((deg) => {
    const r = (deg * Math.PI) / 180;
    return `M100 0 L${(100 - Math.cos(r) * 46).toFixed(1)} ${(Math.sin(r) * 46).toFixed(1)}`;
  });
  const ring = (radius: number) =>
    [0, 18, 36, 54, 72, 90]
      .map((deg, i) => {
        const r = (deg * Math.PI) / 180;
        const x = (100 - Math.cos(r) * radius).toFixed(1);
        const y = (Math.sin(r) * radius).toFixed(1);
        return `${i ? 'Q' : 'M'}${i ? `${(100 - Math.cos(r - 0.16) * radius * 0.86).toFixed(1)} ${(Math.sin(r - 0.16) * radius * 0.86).toFixed(1)} ` : ''}${x} ${y}`;
      })
      .join(' ');
  return (
    <svg className={styles.web} viewBox="0 0 100 100" preserveAspectRatio="xMaxYMin meet" aria-hidden>
      {spokes.map((d) => (
        <path key={d} d={d} />
      ))}
      {[14, 26, 38].map((r) => (
        <path key={r} d={ring(r)} />
      ))}
    </svg>
  );
}
