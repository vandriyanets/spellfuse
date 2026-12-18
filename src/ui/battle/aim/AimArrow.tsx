import { toDegrees } from '../../units';
import styles from './AimArrow.module.css';
import { useAim } from './aimStore';

/** Length of the arrowhead (px); the beaded line stops short of it. */
const HEAD = 28;
/** The arrowhead's half-width and notch depth, as shares of its length. */
const HEAD_HALF_WIDTH = 0.6;
const HEAD_NOTCH = 0.7;
/** The line stops this share of the head's length before the tip. */
const LINE_GAP = 0.6;
const ORIGIN_RADIUS = 9;
/** The curve's control point: a little sideways, mostly "upward" from the attacker. */
const CONTROL_SIDEWAYS = 0.2;
const CONTROL_UPWARD = 0.8;

/**
 * The aiming arrow of a drag-to-target: a line of glowing beads flowing from the attacker
 * (or hero power) to the pointer, gold while searching; once over a valid target it turns
 * red for an attack, blue for a hero power.
 */
export function AimArrow() {
  const { from, to, aim, mode } = useAim();
  if (!from || !to) {
    return null;
  }
  const deltaX = to.x - from.x;
  const deltaY = to.y - from.y;
  // Leave the attacker mostly "upward", then sweep sideways: a thrown arc, straight when vertical.
  const control = { x: from.x + deltaX * CONTROL_SIDEWAYS, y: from.y + deltaY * CONTROL_UPWARD };
  const tangentX = to.x - control.x;
  const tangentY = to.y - control.y;
  const tangentLength = Math.hypot(tangentX, tangentY) || 1;
  const gap = HEAD * LINE_GAP;
  const end = { x: to.x - (tangentX / tangentLength) * gap, y: to.y - (tangentY / tangentLength) * gap };
  const path = `M ${from.x} ${from.y} Q ${control.x} ${control.y} ${end.x} ${end.y}`;
  const angle = toDegrees(Math.atan2(tangentY, tangentX));
  const halfWidth = HEAD * HEAD_HALF_WIDTH;
  return (
    <svg className={styles.arrow} data-aimed={aim ? mode : undefined} aria-hidden data-testid="aim-arrow">
      <circle className={styles.origin} cx={from.x} cy={from.y} r={ORIGIN_RADIUS} />
      <path className={styles.track} d={path} />
      <path className={styles.beads} d={path} />
      <g transform={`translate(${to.x} ${to.y}) rotate(${angle})`}>
        <path
          className={styles.head}
          d={`M 2 0 L ${-HEAD} ${-halfWidth} L ${-HEAD * HEAD_NOTCH} 0 L ${-HEAD} ${halfWidth} Z`}
        />
      </g>
    </svg>
  );
}
