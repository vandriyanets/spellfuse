import clsx from 'clsx';
import type { LabelHTMLAttributes } from 'react';
import styles from './Chip.module.css';

/** A small pill; renders a <label> so it can wrap a checkbox. */
export function Chip({ tone, className, ...rest }: LabelHTMLAttributes<HTMLLabelElement> & { tone?: 'bad' }) {
  // biome-ignore lint/a11y/noLabelWithoutControl: a chip only sometimes wraps a control
  return <label className={clsx(styles.chip, className)} data-tone={tone} {...rest} />;
}
