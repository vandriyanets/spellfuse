import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Element } from '../../../content/schema';
import type { Translate } from '../../../i18n/core';
import { PHONE_QUERY } from '../../layout';
import { db, useStore } from '../../store';
import { useTranslate } from '../../useTranslate';
import { useBattle } from '../BattleContext';
import { AltarCombos } from './AltarCombos';
import { AltarOrb } from './AltarOrb';
import { altarCombos } from './altarQueries';
import styles from './FusionAltar.module.css';
import { type AltarView, useAltarView } from './useAltarView';

/** The tooltip's title and text for each state of the Altar. */
function tipText(view: AltarView, t: Translate): [string, string] {
  const elementName = (element: Element) => t(`rules:element.${element}`);
  const reaction = view.fused?.reaction;
  switch (view.state) {
    case 'charged': {
      const element = view.charge ? elementName(view.charge.element) : '';
      return view.mine
        ? [t('altar.charged', { element }), t('altar.show')]
        : [t('altar.enemyCharged', { element }), t('altar.enemyLead')];
    }
    case 'spent': {
      const title = view.mine ? 'altar.fused' : 'altar.enemyFused';
      return [reaction ? t(title, { reaction }) : t('altar.spent'), t('altar.recharge')];
    }
    default:
      return [
        t('altar.name'),
        view.mine ? t('altar.idle', { value: db.rules.fusionDiscount }) : t('altar.enemyIdle'),
      ];
  }
}

/**
 * The Fusion Altar on the seam between the lanes. Quiet until a spell is cast; charged, it
 * shows every pair the waiting spell can make and lights the hand spells that complete one.
 */
export function FusionAltar() {
  const translate = useTranslate();
  const { t } = useTranslation();
  const { game, draft, selected } = useBattle();
  const view = useAltarView();
  // The cast's spotlight plays in the same spot: the list waits until it's done.
  const staging = useStore((state) => state.stage.length > 0);
  // Opening or closing the list holds for the rest of the turn. Otherwise it opens by itself when
  // your hand can complete a pair (on a phone a tap opens it).
  const [choice, setChoice] = useState<{ turn: number; open: boolean } | null>(null);
  const [peek, setPeek] = useState(false);
  const charge = view.state === 'charged' ? view.charge : undefined;
  const canList = !!charge && view.mine;
  const anyReady = canList && altarCombos(game, charge.element).some((combo) => combo.ready.length);
  const phone = !!window.matchMedia?.(PHONE_QUERY).matches;
  const isOpen = choice?.turn === game.turn ? choice.open : anyReady && !phone;
  const setOpen = (open: boolean) => setChoice({ turn: game.turn, open });
  // A raised card's own Fuse rune says the same, so the list steps aside for its runes.
  const showList = canList && isOpen && !draft && selected === null && !staging;
  const toggle = () => {
    if (!canList) {
      return;
    }
    if (selected !== null) {
      useStore.getState().selectCard(null);
      setOpen(true);
    } else {
      setOpen(!isOpen);
    }
  };
  const [title, text] = tipText(view, translate);
  const stateLabel = view.state === 'spent' ? t('altar.labelSpent') : t('altar.label');
  const label = charge ? t(`rules:element.${charge.element}`) : stateLabel;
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
        {showList && charge && <AltarCombos key="combos" charge={charge} onClose={() => setOpen(false)} />}
        {!(showList && charge) && peek && (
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
        )}
      </AnimatePresence>
    </div>
  );
}
