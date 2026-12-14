import clsx from 'clsx';
import { motion, type Variants } from 'motion/react';
import { useTranslation } from 'react-i18next';
import type { Element } from '../../../content/schema';
import type { ArenaRun } from '../../../modes/arena';
import { TiltCard } from '../../components/TiltCard';
import { db, useStore } from '../../store';
import styles from './Arena.module.css';
import { HeroCard } from './HeroCard';
import pick from './HeroPick.module.css';
import { usePickKeys, useTake } from './usePick';

const DEAL: Variants = {
  hidden: (i: number) => ({ opacity: 0, y: 140, rotate: (i - 1) * 9, scale: 0.8 }),
  shown: (i: number) => ({
    opacity: 1,
    y: 0,
    rotate: 0,
    scale: 1,
    transition: { type: 'spring', stiffness: 170, damping: 20, delay: 0.1 + i * 0.12 },
  }),
  chosen: { scale: 1.1, y: -10, transition: { type: 'spring', stiffness: 260, damping: 16 } },
  passed: { opacity: 0, y: 90, scale: 0.85, transition: { duration: 0.35, ease: 'easeIn' } },
};

/** Choose one of three offered mages. */
export function HeroPick({ run, onAura }: { run: ArenaRun; onAura: (el?: Element) => void }) {
  const { t } = useTranslation();
  const { taking, take } = useTake((i) => useStore.getState().arenaChooseHero(i), 650);
  const choose = (i: number) => {
    onAura(db.heroes.get(run.heroOptions[i]!.heroId)!.element);
    take(i);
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
        {run.heroOptions.map((h, i) => {
          const hero = db.heroes.get(h.heroId)!;
          return (
            <motion.div
              key={hero.id}
              className={styles.option}
              custom={i}
              variants={DEAL}
              initial="hidden"
              animate={taking === null ? 'shown' : taking === i ? 'chosen' : 'passed'}
            >
              <TiltCard
                element={hero.element}
                max={9}
                disabled={taking !== null}
                lit={taking === i}
                onHoverChange={(on) => taking === null && onAura(on ? hero.element : undefined)}
              >
                <HeroCard hero={hero} secondary={h.secondary} onClick={() => choose(i)} />
              </TiltCard>
              <kbd className={styles.key}>{i + 1}</kbd>
            </motion.div>
          );
        })}
      </div>
      <p className={styles.hint}>{t('arena.keysHint', { n: run.heroOptions.length })}</p>
    </div>
  );
}
