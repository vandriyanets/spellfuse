import { motion } from 'motion/react';
import { useId } from 'react';
import styles from './Segmented.module.css';

export interface SegmentedProps<T extends string> {
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  label: string;
}

/** A row of toggle buttons where exactly one is pressed; the highlight slides to it. */
export function Segmented<T extends string>({ value, options, onChange, label }: SegmentedProps<T>) {
  const id = useId();
  return (
    <div className={styles.seg} role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
        >
          {value === option.value && (
            <motion.span
              layoutId={id}
              className={styles.pill}
              transition={{ type: 'spring', stiffness: 500, damping: 38 }}
            />
          )}
          <span className={styles.text}>{option.label}</span>
        </button>
      ))}
    </div>
  );
}
