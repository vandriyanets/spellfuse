import type { ReactNode } from 'react';
import styles from './PickButton.module.css';

/** A selectable tile (deck, hero, reaction…) with an optional leading visual. */
export function PickButton({
  title,
  sub,
  children,
  icon,
  element,
  pressed,
  onClick,
}: {
  title: string;
  sub?: ReactNode;
  children?: ReactNode;
  icon?: ReactNode;
  element?: string;
  pressed?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={styles.pick}
      data-pick
      data-el={element}
      aria-pressed={pressed}
      onClick={onClick}
    >
      {icon}
      <div>
        <h3>{title}</h3>
        {sub && <div className={styles.sub}>{sub}</div>}
        {children}
      </div>
    </button>
  );
}

export function PickGrid({ children }: { children: ReactNode }) {
  return (
    <div className={styles.grid} data-stagger>
      {children}
    </div>
  );
}
