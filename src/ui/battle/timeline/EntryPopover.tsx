import { motion } from 'motion/react';
import { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { type HistoryEntry, HUMAN, sideOf } from '../../store';
import { EntryCards } from './EntryCards';
import styles from './EntryPopover.module.css';
import { entryElement, entryTitle, entryVerb } from './entryText';
import { EFFECT_ICON, ENTRY_ICON } from './icons';

/** Placement and motion of the detail card (px and seconds). */
const POPOVER = {
  /** Kept this far from the window's top and bottom edges. */
  marginPx: 8,
  /** Gap between the card and the timeline row it explains. */
  gapPx: 14,
  enter: { opacity: 0, x: 16, scale: 0.94 },
  exit: { opacity: 0, x: 10, scale: 0.97, transition: { duration: 0.12 } },
  spring: { type: 'spring', stiffness: 500, damping: 34 },
  effectSlidePx: 8,
  firstEffectDelay: 0.05,
  effectStagger: 0.035,
} as const;

/** Floating detail card beside the timeline: who did what, the cards, and every effect. */
export function EntryPopover({ entry, anchor }: { entry: HistoryEntry; anchor: DOMRect }) {
  const { t } = useTranslation();
  const ref = useRef<HTMLDivElement>(null);
  const [top, setTop] = useState(anchor.top);
  useLayoutEffect(() => {
    const height = ref.current?.offsetHeight ?? 0;
    const centred = anchor.top + anchor.height / 2 - height / 2;
    setTop(Math.max(POPOVER.marginPx, Math.min(centred, window.innerHeight - height - POPOVER.marginPx)));
  }, [anchor]);
  const mine = entry.player === HUMAN;
  const Icon = ENTRY_ICON[entry.kind];
  return createPortal(
    <motion.div
      ref={ref}
      className={styles.pop}
      role="tooltip"
      data-side={mine ? 'me' : 'foe'}
      data-el={entryElement(entry)}
      style={{ top, right: window.innerWidth - anchor.left + POPOVER.gapPx }}
      initial={POPOVER.enter}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={POPOVER.exit}
      transition={POPOVER.spring}
    >
      <header className={styles.head}>
        <Icon size={15} />
        <span className={styles.who}>{mine ? t('history.you') : t('history.opponent')}</span>
        <span>{entryVerb(entry, t)}</span>
      </header>
      <div className={styles.title}>{entryTitle(entry, t)}</div>
      <EntryCards entry={entry} />
      {entry.reaction && (
        <div className={styles.reaction}>{t('history.reaction', { reaction: entry.reaction })}</div>
      )}
      <ul className={styles.effects}>
        {entry.effects.map((fx, index) => {
          const FxIcon = EFFECT_ICON[fx.kind];
          return (
            <motion.li
              key={fx.id}
              data-kind={fx.kind}
              data-side={sideOf(fx.side)}
              initial={{ opacity: 0, x: POPOVER.effectSlidePx }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: POPOVER.firstEffectDelay + index * POPOVER.effectStagger }}
            >
              <FxIcon size={13} />
              {fx.text}
            </motion.li>
          );
        })}
        {!entry.effects.length && <li className={styles.none}>{t('history.noEffects')}</li>}
      </ul>
    </motion.div>,
    document.body,
  );
}
