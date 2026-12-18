import clsx from 'clsx';
import { motion, type Variants } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { heroOf } from '../../../content/db';
import type { Element } from '../../../content/schema';
import type { ArenaRun } from '../../../modes/arena';
import { TiltCard } from '../../components/TiltCard';
import { PICK_MS } from '../../motion';
import { db, useStore } from '../../store';
import styles from './Arena.module.css';
import { HeroCard } from './HeroCard';
import pick from './HeroPick.module.css';
import { optionState, usePickKeys, useTake } from './usePick';

/** The three mages are dealt in a fan around the middle one, each a beat after the last. */
const FAN = { tiltDeg: 9, firstDelay: 0.1, stagger: 0.12 } as const;
/** Mages lean less than draft cards when hovered. */
const MAX_TILT_DEG = 9;

const DEAL: Variants = {
  hidden: (slot: number) => ({ opacity: 0, y: 140, rotate: (slot - 1) * FAN.tiltDeg, scale: 0.8 }),
  shown: (slot: number) => ({
    opacity: 1,
    y: 0,
    rotate: 0,
    scale: 1,
    transition: { type: 'spring', stiffness: 170, damping: 20, delay: FAN.firstDelay + slot * FAN.stagger },
  }),
  chosen: { scale: 1.1, y: -10, transition: { type: 'spring', stiffness: 260, damping: 16 } },
  passed: { opacity: 0, y: 90, scale: 0.85, transition: { duration: 0.35, ease: 'easeIn' } },
};

/** Choose one of three offered mages. */
export function HeroPick({ run, onAura }: { run: ArenaRun; onAura: (element?: Element) => void }) {
  const { t } = useTranslation();
  const { taking, take } = useTake((slot) => useStore.getState().arenaChooseHero(slot), PICK_MS.hero);
  const choose = (slot: number) => {
    const option = run.heroOptions[slot];
    if (option) {
      onAura(heroOf(db, option.heroId).element);
    }
    take(slot);
  };
  usePickKeys(run.heroOptions.length, choose);
  return (
    <div className={pick.screen}>
      <motion.h2
        className={styles.prompt}
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        {t('arena.chooseHero')}
      </motion.h2>
      <div className={clsx(pick.row, styles.options)}>
        {run.heroOptions.map((option, slot) => {
          const hero = heroOf(db, option.heroId);
          return (
            <motion.div
              key={hero.id}
              className={styles.option}
              custom={slot}
              variants={DEAL}
              initial="hidden"
              animate={optionState(taking, slot, 'chosen')}
            >
              <TiltCard
                element={hero.element}
                max={MAX_TILT_DEG}
                disabled={taking !== null}
                lit={taking === slot}
                onHoverChange={(hovered) => taking === null && onAura(hovered ? hero.element : undefined)}
              >
                <HeroCard hero={hero} secondary={option.secondary} onClick={() => choose(slot)} />
              </TiltCard>
              <kbd className={styles.key}>{slot + 1}</kbd>
            </motion.div>
          );
        })}
      </div>
      <p className={styles.hint}>{t('arena.keysHint', { value: run.heroOptions.length })}</p>
    </div>
  );
}
