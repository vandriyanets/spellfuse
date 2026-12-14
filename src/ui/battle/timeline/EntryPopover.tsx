import { motion } from 'motion/react';
import { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { type HistoryEntry, HUMAN } from '../../store';
import { EntryCards } from './EntryCards';
import styles from './EntryPopover.module.css';
import { entryElement, entryTitle, entryVerb } from './entryText';
import { EFFECT_ICON, ENTRY_ICON } from './icons';

/** Floating detail card beside the timeline: who did what, the cards, and every effect. */
export function EntryPopover({ entry, anchor }: { entry: HistoryEntry; anchor: DOMRect }) {
  const { t } = useTranslation();
  const ref = useRef<HTMLDivElement>(null);
  const [top, setTop] = useState(anchor.top);
  useLayoutEffect(() => {
    const h = ref.current?.offsetHeight ?? 0;
    const want = anchor.top + anchor.height / 2 - h / 2;
    setTop(Math.max(8, Math.min(want, window.innerHeight - h - 8)));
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
      style={{ top, right: window.innerWidth - anchor.left + 14 }}
      initial={{ opacity: 0, x: 16, scale: 0.94 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: 10, scale: 0.97, transition: { duration: 0.12 } }}
      transition={{ type: 'spring', stiffness: 500, damping: 34 }}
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
        {entry.effects.map((fx, i) => {
          const FxIcon = EFFECT_ICON[fx.kind];
          return (
            <motion.li
              key={fx.id}
              data-kind={fx.kind}
              data-side={fx.side === undefined ? undefined : fx.side === HUMAN ? 'me' : 'foe'}
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.05 + i * 0.035 }}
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
