import styles from './AimArrow.module.css';
import { useAim } from './aimStore';

/** Length of the arrowhead (px); the beaded line stops short of it. */
const HEAD = 28;

/**
 * The aiming arrow of a drag-to-target: a line of glowing beads flowing from the attacker
 * (or hero power) to the pointer, gold while searching; once over a valid target it turns
 * red for an attack, blue for a hero power.
 */
export function AimArrow() {
  const { from, to, aim, mode } = useAim();
  if (!from || !to) return null;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  // Leave the attacker mostly "upward", then sweep sideways: a thrown arc, straight when vertical.
  const c = { x: from.x + dx * 0.2, y: from.y + dy * 0.8 };
  const tx = to.x - c.x;
  const ty = to.y - c.y;
  const tl = Math.hypot(tx, ty) || 1;
  const end = { x: to.x - (tx / tl) * HEAD * 0.6, y: to.y - (ty / tl) * HEAD * 0.6 };
  const d = `M ${from.x} ${from.y} Q ${c.x} ${c.y} ${end.x} ${end.y}`;
  const angle = (Math.atan2(ty, tx) * 180) / Math.PI;
  return (
    <svg className={styles.arrow} data-aimed={aim ? mode : undefined} aria-hidden data-testid="aim-arrow">
      <circle className={styles.origin} cx={from.x} cy={from.y} r={9} />
      <path className={styles.track} d={d} />
      <path className={styles.beads} d={d} />
      <g transform={`translate(${to.x} ${to.y}) rotate(${angle})`}>
        <path
          className={styles.head}
          d={`M 2 0 L ${-HEAD} ${-HEAD * 0.6} L ${-HEAD * 0.7} 0 L ${-HEAD} ${HEAD * 0.6} Z`}
        />
      </g>
    </svg>
  );
}
