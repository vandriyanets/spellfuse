import { Lock } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import type { PlayerState } from '../../../engine/types';
import { flag } from '../../kit';
import { db } from '../../store';
import gems from './Crystals.module.css';
import { manaCrystals } from './crystals';
import styles from './ManaBar.module.css';

/**
 * Mana: a glowing orb with the mana you can spend now, and a row of crystal sockets
 * (available / spent / locked by Overcharge / not earned yet). `preview` is a cost the
 * player is considering: the crystals it would use turn gold, missing ones turn red, and a
 * bubble floats above the bar with the cost. The bubble is out of the layout flow, so
 * pointing at cards never resizes (or shifts) the bar.
 */
export function ManaBar({
  player,
  preview,
  compact,
}: {
  player: PlayerState;
  preview?: number | null;
  compact?: boolean;
}) {
  const { t } = useTranslation();
  const crystals = manaCrystals(player, db.rules.maxMana, preview);
  const short = preview != null && preview > player.mana;
  return (
    <div
      className={styles.mana}
      data-compact={flag(compact)}
      data-empty={flag(player.mana === 0)}
      role="img"
      aria-label={`${t('battle.mana', { value: player.mana, max: player.maxMana })}${
        player.lockNext ? `, ${t('battle.lockNext', { value: player.lockNext })}` : ''
      }`}
    >
      <div className={styles.orb}>
        <motion.span
          key={player.mana}
          className={styles.count}
          initial={{ scale: 1.6, opacity: 0.4 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 420, damping: 18 }}
        >
          {player.mana}
        </motion.span>
        <span className={styles.max}>/{player.maxMana}</span>
      </div>
      <div className={gems.crystals}>
        {crystals.map((crystal, index) => (
          <span
            key={index}
            className={gems.slot}
            data-state={crystal.state}
            data-warn={flag(crystal.warn)}
            style={{ '--index': index } as CSSProperties}
          >
            <span className={gems.shape}>
              <span className={gems.gem} />
            </span>
          </span>
        ))}
      </div>
      <AnimatePresence>
        {preview != null && preview > 0 && (
          <motion.span
            key="cost"
            className={styles.chip}
            data-short={flag(short)}
            initial={{ opacity: 0, y: 6, scale: 0.85 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.9, transition: { duration: 0.12 } }}
            transition={{ type: 'spring', stiffness: 520, damping: 30 }}
          >
            {short ? (
              t('battle.manaNeed', { value: preview - player.mana })
            ) : (
              <>
                −{preview}
                <span className={styles.left}>{t('battle.manaLeft', { value: player.mana - preview })}</span>
              </>
            )}
          </motion.span>
        )}
      </AnimatePresence>
      {player.lockNext > 0 && !compact && (
        <span className={styles.lock} title={t('battle.lockNext', { value: player.lockNext })}>
          <Lock size={13} /> {player.lockNext}
        </span>
      )}
    </div>
  );
}
