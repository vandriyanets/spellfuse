import clsx from 'clsx';
import { flag } from '../../kit';
import styles from './StatBadge.module.css';

/** Attack or Health bubble. Position it with `className`. */
export function StatBadge({
  kind,
  value,
  hurt,
  buffed,
  className,
}: {
  kind: 'atk' | 'hp';
  value: number;
  hurt?: boolean;
  buffed?: boolean;
  className?: string;
}) {
  return (
    <div
      className={clsx(styles.stat, className)}
      data-kind={kind}
      data-hurt={flag(hurt)}
      data-buffed={flag(buffed)}
    >
      {value}
    </div>
  );
}
