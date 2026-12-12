import styles from './Toast.module.css';

export function Toast({ text }: { text: string }) {
  return (
    <div className={styles.toast} role="status">
      {text}
    </div>
  );
}
