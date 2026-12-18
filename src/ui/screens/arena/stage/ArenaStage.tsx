import { ArrowLeft } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { Element } from '../../../../content/schema';
import { spread } from '../../../components/motes';
import styles from './ArenaStage.module.css';

/** Fixed pseudo-random embers (see `spread`), so the backdrop looks the same on every render. */
const EMBER = {
  count: 18,
  leftPercent: { stride: 37, phase: 11, span: 100 },
  sizePx: { base: 3, stride: 5, span: 4 },
  seconds: { base: 11, stride: 7, span: 9 },
  /** Already partway through their drift when the stage opens. */
  headStartSeconds: { stride: 2.3, span: 14 },
} as const;

const MOTES = Array.from({ length: EMBER.count }, (_, mote) => ({
  left: `${spread(EMBER.leftPercent, mote)}%`,
  width: `${spread(EMBER.sizePx, mote)}px`,
  animationDuration: `${spread(EMBER.seconds, mote)}s`,
  animationDelay: `${-spread(EMBER.headStartSeconds, mote)}s`,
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
        {MOTES.map((style, mote) => (
          <span key={mote} className={styles.mote} style={style} />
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
