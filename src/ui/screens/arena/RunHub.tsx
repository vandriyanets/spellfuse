import { Swords } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type ArenaRun, nextOpponent } from '../../../modes/arena';
import { RunLives } from '../../components/run/RunLives';
import { RunTrail } from '../../components/run/RunTrail';
import { GameButton } from '../../kit';
import { db, useStore } from '../../store';
import styles from './Arena.module.css';
import { DeckTray } from './DeckTray';
import hub from './hub/RunHub.module.css';
import { Versus } from './hub/Versus';

const RISE = (delay: number) => ({
  initial: { opacity: 0, y: 26 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.45, delay },
});

/** Retire the run, after an in-game "are you sure?" (not a browser dialog). */
function Retire() {
  const { t } = useTranslation();
  const [asking, setAsking] = useState(false);
  return (
    <AnimatePresence mode="wait" initial={false}>
      {asking ? (
        <motion.div key="ask" className={hub.ask} {...RISE(0)}>
          <span>{t('arena.abandonConfirm')}</span>
          <GameButton tone="glass" onClick={() => useStore.getState().arenaAbandon()}>
            {t('arena.abandon')}
          </GameButton>
          <GameButton tone="glass" onClick={() => setAsking(false)}>
            {t('arena.keepGoing')}
          </GameButton>
        </motion.div>
      ) : (
        <motion.button key="retire" type="button" className={hub.retire} onClick={() => setAsking(true)}>
          {t('arena.abandon')}
        </motion.button>
      )}
    </AnimatePresence>
  );
}

/** Between matches: you against the next challenger, the road to the crown, and the deck. */
/** The hub rises in order: the road, then the buttons (seconds). */
const HUB_DELAY = { road: 0.55, actions: 0.7 } as const;

export function RunHub({ run }: { run: ArenaRun }) {
  const { t } = useTranslation();
  const opponent = useMemo(() => nextOpponent(db, run), [run]);
  return (
    <div className={styles.hub}>
      <div className={hub.main}>
        <Versus run={run} opponent={opponent} />
        <motion.div className={hub.road} {...RISE(HUB_DELAY.road)}>
          <div className={hub.caption}>{t('arena.road')}</div>
          {run.hero && <RunTrail run={run} heroId={run.hero.heroId} />}
          <RunLives run={run} />
        </motion.div>
        <motion.div className={hub.actions} {...RISE(HUB_DELAY.actions)}>
          <GameButton className={hub.fight} onClick={() => useStore.getState().arenaPlay()}>
            <Swords size="1.1em" aria-hidden /> {t('arena.fight')}
          </GameButton>
          <Retire />
        </motion.div>
      </div>
      <DeckTray picks={run.picks} />
    </div>
  );
}
