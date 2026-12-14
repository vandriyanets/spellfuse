import clsx from 'clsx';
import { AnimatePresence, motion } from 'motion/react';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Element } from '../../../content/schema';
import type { ArenaRun } from '../../../modes/arena';
import { CardView } from '../../components/card/CardView';
import { TiltCard } from '../../components/TiltCard';
import { db, useStore } from '../../store';
import styles from './Arena.module.css';
import { DeckTray } from './DeckTray';
import draft from './DraftView.module.css';
import { DEAL } from './deal';
import { usePickKeys, useTake } from './usePick';

/** Pick 1 of 3 cards; the deck tray previews the hovered card. */
export function DraftView({ run, onAura }: { run: ArenaRun; onAura: (el?: Element) => void }) {
  const { t } = useTranslation();
  const [hover, setHover] = useState<string | null>(null);
  const [flight, setFlight] = useState({ x: 0, y: -80 });
  const slots = useRef<(HTMLDivElement | null)[]>([]);
  const tray = useRef<HTMLElement>(null);
  const { taking, take } = useTake((i) => {
    setHover(null);
    onAura(undefined);
    useStore.getState().arenaPick(run.offer[i]!);
  }, 560);
  const pick = (i: number) => {
    const from = slots.current[i]?.getBoundingClientRect();
    const to = tray.current?.getBoundingClientRect();
    if (from && to)
      setFlight({
        x: to.left + to.width / 2 - (from.left + from.width / 2),
        y: to.top + Math.min(160, to.height / 2) - (from.top + from.height / 2),
      });
    take(i);
  };
  usePickKeys(run.offer.length, pick);
  const size = db.rules.deckSize;
  const round = run.picks.length;
  const preview = taking !== null ? run.offer[taking]! : hover;

  return (
    <div className={draft.draft}>
      <section className={draft.table}>
        <div className={draft.banner}>
          <h2 className={styles.prompt}>{t('arena.draftPrompt')}</h2>
          <div className={draft.progress} role="img" aria-label={t('arena.pick', { n: round + 1, of: size })}>
            <div style={{ width: `${(100 * round) / size}%` }} />
          </div>
          <div className={draft.count}>{t('arena.pick', { n: round + 1, of: size })}</div>
        </div>
        <AnimatePresence mode="wait">
          <motion.div
            key={round}
            className={clsx(draft.offers, styles.options)}
            exit={{ opacity: 0, transition: { duration: 0.1 } }}
          >
            {run.offer.map((id, i) => {
              const def = db.cards.get(id)!;
              return (
                <motion.div
                  key={id}
                  ref={(el) => {
                    slots.current[i] = el;
                  }}
                  className={styles.option}
                  custom={{ i, ...flight }}
                  variants={DEAL}
                  initial="hidden"
                  animate={taking === null ? 'shown' : taking === i ? 'taken' : 'passed'}
                >
                  <TiltCard
                    element={def.element}
                    disabled={taking !== null}
                    lit={taking === i}
                    onHoverChange={(on) => {
                      if (taking !== null) return;
                      setHover(on ? id : null);
                      onAura(on ? def.element : undefined);
                    }}
                  >
                    <CardView def={def} size="lg" flavor onClick={() => pick(i)} />
                  </TiltCard>
                  <kbd className={styles.key}>{i + 1}</kbd>
                </motion.div>
              );
            })}
          </motion.div>
        </AnimatePresence>
        <p className={styles.hint}>{t('arena.keysHint', { n: run.offer.length })}</p>
      </section>
      <DeckTray ref={tray} picks={run.picks} preview={preview} />
    </div>
  );
}
