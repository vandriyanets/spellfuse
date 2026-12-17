import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Element } from '../../../content/schema';
import { db, useStore } from '../../store';
import { useBattle } from '../BattleContext';
import { AltarCombos } from './AltarCombos';
import { AltarOrb } from './AltarOrb';
import { altarCombos } from './altarQueries';
import styles from './FusionAltar.module.css';
import { type AltarView, useAltarView } from './useAltarView';

type T = ReturnType<typeof useTranslation>['t'];

/** The tooltip's title and text for each state of the Altar. */
function tipText(view: AltarView, t: T): [string, string] {
  const el = (e: Element) => t(`rules:element.${e}`);
  const reaction = view.fused?.reaction;
  switch (view.state) {
    case 'charged':
      return view.mine
        ? [t('altar.charged', { element: el(view.charge!.element) }), t('altar.show')]
        : [t('altar.enemyCharged', { element: el(view.charge!.element) }), t('altar.enemyLead')];
    case 'spent': {
      const title = view.mine ? 'altar.fused' : 'altar.enemyFused';
      return [reaction ? t(title, { reaction }) : t('altar.spent'), t('altar.recharge')];
    }
    default:
      return [
        t('altar.name'),
        view.mine ? t('altar.idle', { n: db.rules.fusionDiscount }) : t('altar.enemyIdle'),
      ];
  }
}

/**
 * The Fusion Altar on the seam between the lanes. Quiet until a spell is cast; charged, it
 * shows every pair the waiting spell can make and lights the hand spells that complete one.
 */
export function FusionAltar() {
  const { t } = useTranslation();
  const { game, draft, selected } = useBattle();
  const view = useAltarView();
  // The cast's spotlight plays in the same spot: the list waits until it's done.
  const staging = useStore((s) => s.stage.length > 0);
  // Opening or closing the list holds for the rest of the turn. Otherwise it opens by itself when
  // your hand can complete a pair (on a phone a tap opens it).
  const [choice, setChoice] = useState<{ turn: number; open: boolean } | null>(null);
  const [peek, setPeek] = useState(false);
  const canList = view.state === 'charged' && view.mine;
  const anyReady = canList && altarCombos(game, view.charge!.element).some((c) => c.ready.length);
  const phone = !!window.matchMedia?.('(max-width: 700px)').matches;
  const isOpen = choice?.turn === game.turn ? choice.open : anyReady && !phone;
  const setOpen = (open: boolean) => setChoice({ turn: game.turn, open });
  // A raised card's own Fuse rune says the same, so the list steps aside for its runes.
  const showList = canList && isOpen && !draft && selected === null && !staging;
  const toggle = () => {
    if (!canList) return;
    if (selected !== null) {
      useStore.getState().selectCard(null);
      setOpen(true);
    } else setOpen(!isOpen);
  };
  const [title, text] = tipText(view, t);
  const label =
    view.state === 'charged'
      ? t(`rules:element.${view.charge!.element}`)
      : t(view.state === 'spent' ? 'altar.labelSpent' : 'altar.label');
  return (
    <div className={styles.altar} data-state={view.state} data-testid="fusion-altar">
      <div className={styles.stand}>
        <AltarOrb
          view={view}
          label={`${t('altar.name')}: ${title}`}
          expanded={canList ? showList : undefined}
          onClick={toggle}
          onPeek={setPeek}
        />
        <span className={styles.label} aria-hidden>
          {label}
        </span>
      </div>
      <AnimatePresence>
        {showList && view.charge ? (
          <AltarCombos key="combos" charge={view.charge} onClose={() => setOpen(false)} />
        ) : peek ? (
          <motion.div
            key="tip"
            className={styles.tip}
            role="tooltip"
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -8 }}
          >
            <b>{title}</b>
            <p>{text}</p>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
