import clsx from 'clsx';
import type { HTMLAttributes } from 'react';
import styles from './Layout.module.css';

type DivProps = HTMLAttributes<HTMLDivElement>;

/** Horizontal, wrapping flex row. */
export const Row = ({ className, ...rest }: DivProps) => (
  <div className={clsx(styles.row, className)} {...rest} />
);

/** Vertical grid with a gap. */
export const Stack = ({ className, ...rest }: DivProps) => (
  <div className={clsx(styles.stack, className)} {...rest} />
);

/** Secondary text. */
export const Muted = ({ className, ...rest }: HTMLAttributes<HTMLParagraphElement>) => (
  <p className={clsx(styles.muted, className)} {...rest} />
);
