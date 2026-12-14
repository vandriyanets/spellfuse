import { ArrowLeft } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { Element } from '../../../../content/schema';
import styles from './ArenaStage.module.css';

/** Fixed pseudo-random embers, so the backdrop looks the same on every render. */
const MOTES = Array.from({ length: 18 }, (_, i) => ({
  left: `${(i * 37 + 11) % 100}%`,
  width: `${3 + ((i * 5) % 4)}px`,
  animationDuration: `${11 + ((i * 7) % 9)}s`,
  animationDelay: `${-((i * 2.3) % 14)}s`,
})) satisfies CSSProperties[];

/**
 * Full-viewport game stage: a lit table with a vignette, a glow tinted by `aura`
 * (the hovered or chosen element), drifting embers and a slim HUD on top.
 */
export function ArenaStage({
  title,
  sub,
  onBack,
  extra,
  aura,
  children,
}: {
  title: string;
  sub?: ReactNode;
  onBack: () => void;
  extra?: ReactNode;
  aura?: Element;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <div className={styles.stage}>
      <div className={styles.backdrop} data-el={aura} aria-hidden>
        {MOTES.map((style, i) => (
          <span key={i} className={styles.mote} style={style} />
        ))}
      </div>
      <header className={styles.hud}>
        <button type="button" className={styles.back} onClick={onBack} aria-label={t('common.back')}>
          <ArrowLeft size={20} />
        </button>
        <div className={styles.heading}>
          <h1>{title}</h1>
          {sub && <div className={styles.sub}>{sub}</div>}
        </div>
        {extra}
      </header>
      <main className={styles.content}>{children}</main>
    </div>
  );
}
