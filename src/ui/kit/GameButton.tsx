import clsx from 'clsx';
import type { ButtonHTMLAttributes } from 'react';
import styles from './GameButton.module.css';

export interface GameButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** gold: the big call to action (glows, shimmers); glass: a quiet choice on a dark stage. */
  tone?: 'gold' | 'glass';
}

/**
 * A button for full-screen game stages (arena hub, battle results), where the parchment
 * `Button` would look like a web form. Carries data-variant so UI sounds still play.
 */
export function GameButton({ tone = 'gold', className, type = 'button', ...rest }: GameButtonProps) {
  return (
    <button
      type={type}
      className={clsx(styles.btn, className)}
      data-tone={tone}
      data-variant={tone === 'gold' ? 'primary' : 'ghost'}
      {...rest}
    />
  );
}
