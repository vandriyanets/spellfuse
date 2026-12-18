import clsx from 'clsx';
import { AnimatePresence, motion } from 'motion/react';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Element } from '../../../content/schema';
import type { ArenaRun } from '../../../modes/arena';
import { PICK_MS } from '../../motion';
import { db, useStore } from '../../store';
import { percent } from '../../units';
import styles from './Arena.module.css';
import { DeckTray } from './DeckTray';
import { DraftOffer } from './DraftOffer';
import draft from './DraftView.module.css';
import { usePickKeys, useTake } from './usePick';

/** The picked card lands near the top of the tray: halfway down a short tray, at most this far (px). */
const LANDING_MAX_DROP_PX = 160;
/** Until a card is measured, it flies straight up. */
const DEFAULT_FLIGHT = { x: 0, y: -80 };

/** How far the picked card flies, from the middle of its slot to its landing spot in the tray. */
function flightBetween(from: DOMRect, to: DOMRect): { x: number; y: number } {
  return {
    x: to.left + to.width / 2 - (from.left + from.width / 2),
    y: to.top + Math.min(LANDING_MAX_DROP_PX, to.height / 2) - (from.top + from.height / 2),
  };
}

/** The prompt and how far through the draft we are. */
function DraftBanner({ round }: { round: number }) {
  const { t } = useTranslation();
  const size = db.rules.deckSize;
  const label = t('arena.pick', { value: round + 1, of: size });
  return (
    <div className={draft.banner}>
      <h2 className={styles.prompt}>{t('arena.draftPrompt')}</h2>
      <div className={draft.progress} role="img" aria-label={label}>
        <div style={{ width: percent(round / size) }} />
      </div>
      <div className={draft.count}>{label}</div>
    </div>
  );
}

/** Pick 1 of 3 cards; the deck tray previews the hovered card. */
export function DraftView({ run, onAura }: { run: ArenaRun; onAura: (element?: Element) => void }) {
  const { t } = useTranslation();
  const [hover, setHover] = useState<string | null>(null);
  const [flight, setFlight] = useState(DEFAULT_FLIGHT);
  const slots = useRef<(HTMLDivElement | null)[]>([]);
  const tray = useRef<HTMLElement>(null);
  const { taking, take } = useTake((slot) => {
    setHover(null);
    onAura(undefined);
    const id = run.offer[slot];
    if (id) {
      useStore.getState().arenaPick(id);
    }
  }, PICK_MS.card);
  const pick = (slot: number) => {
    const from = slots.current[slot]?.getBoundingClientRect();
    const to = tray.current?.getBoundingClientRect();
    if (from && to) {
      setFlight(flightBetween(from, to));
    }
    take(slot);
  };
  const hoverOffer = (id: string | null, element?: Element) => {
    setHover(id);
    onAura(element);
  };
  usePickKeys(run.offer.length, pick);
  const round = run.picks.length;
  const preview = (taking === null ? hover : run.offer[taking]) ?? null;

  return (
    <div className={draft.draft}>
      <section className={draft.table}>
        <DraftBanner round={round} />
        <AnimatePresence mode="wait">
          <motion.div
            key={round}
            className={clsx(draft.offers, styles.options)}
            exit={{ opacity: 0, transition: { duration: 0.1 } }}
          >
            {run.offer.map((id, slot) => (
              <DraftOffer
                key={id}
                id={id}
                slot={slot}
                flight={flight}
                taking={taking}
                onPick={pick}
                onHover={hoverOffer}
                slotRef={(element) => {
                  slots.current[slot] = element;
                }}
              />
            ))}
          </motion.div>
        </AnimatePresence>
        <p className={styles.hint}>{t('arena.keysHint', { value: run.offer.length })}</p>
      </section>
      <DeckTray ref={tray} picks={run.picks} preview={preview} />
    </div>
  );
}
