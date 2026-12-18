import { X } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { reactionText } from '../../../content/text';
import { ElementIcon } from '../../components/card/ElementIcon';
import { db } from '../../store';
import { useBattle } from '../BattleContext';
import styles from './AltarCombos.module.css';
import { type AltarCombo, altarCombos } from './altarQueries';
import { ComboRow } from './ComboRow';
import { OtherPairs } from './OtherPairs';
import type { AltarView } from './useAltarView';

type Charge = NonNullable<AltarView['charge']>;

/**
 * The charged Altar's combinations: one row per Reaction your hand can make now (point to light
 * its spells in your hand, click a spell to pick it), then the other pairs (OtherPairs).
 */
export function AltarCombos({ charge, onClose }: { charge: Charge; onClose: () => void }) {
  const { t } = useTranslation();
  const { game, setAltarHover } = useBattle();
  // Don't leave hand cards lit when the list closes under the pointer.
  useEffect(() => () => setAltarHover(null), [setAltarHover]);
  const combos = altarCombos(game, charge.element);
  const ready = combos.filter((combo) => combo.ready.length);
  const rest = combos.filter((combo) => !combo.ready.length);
  const name = (altarCombo: AltarCombo) => altarCombo.reaction?.name ?? t('altar.prism');
  const text = (altarCombo: AltarCombo) =>
    altarCombo.reaction ? reactionText(db, altarCombo.reaction) : t('altar.prismText');
  const point = (combo: AltarCombo | null) => setAltarHover(combo ? combo.key : null);
  return (
    <motion.section
      className={styles.panel}
      data-el={charge.element}
      aria-label={t('altar.name')}
      initial={{ opacity: 0, x: -14 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -14 }}
    >
      <header className={styles.head}>
        <span className={styles.sigil}>
          <ElementIcon element={charge.element} />
        </span>
        <div className={styles.title}>
          <b>{t('altar.charged', { element: t(`rules:element.${charge.element}`) })}</b>
          <small>{db.cards.get(charge.cardId)?.name}</small>
        </div>
        <button
          type="button"
          className={styles.close}
          aria-label={t('altar.hide')}
          title={t('altar.hide')}
          onClick={onClose}
        >
          <X aria-hidden />
        </button>
      </header>
      <p className={styles.lead}>{t('altar.lead', { value: db.rules.fusionDiscount })}</p>
      {ready.length ? (
        <ul className={styles.ready} data-stagger>
          {ready.map((combo) => (
            <ComboRow
              key={combo.key}
              combo={combo}
              altar={charge.element}
              name={name(combo)}
              text={text(combo)}
              onPoint={(pointing) => point(pointing ? combo : null)}
            />
          ))}
        </ul>
      ) : (
        <p className={styles.none}>{t('altar.noneReady')}</p>
      )}
      <OtherPairs combos={rest} name={name} text={text} />
    </motion.section>
  );
}
