import clsx from 'clsx';
import { useRef } from 'react';
import { flag, useBump } from '../../kit';
import styles from './StatBadge.module.css';

/** Attack, Health or (weapon) Durability bubble. Position it with `className`. */
export function StatBadge({
  kind,
  value,
  hurt,
  buffed,
  className,
}: {
  kind: 'atk' | 'hp' | 'dur';
  value: number;
  hurt?: boolean;
  buffed?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useBump(ref, value);
  return (
    <div
      ref={ref}
      className={clsx(styles.stat, className)}
      data-kind={kind}
      data-hurt={flag(hurt)}
      data-buffed={flag(buffed)}
    >
      {value}
    </div>
  );
}
