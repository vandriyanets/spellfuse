import clsx from 'clsx';
import type { HTMLAttributes } from 'react';
import styles from './Panel.module.css';

export function Panel({ padded, className, ...rest }: HTMLAttributes<HTMLDivElement> & { padded?: boolean }) {
  return <div className={clsx(styles.panel, padded && styles.padded, className)} {...rest} />;
}
