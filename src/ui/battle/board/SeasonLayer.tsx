import { AnimatePresence, motion } from 'motion/react';
import type { AmbientSpec, Season } from '../../../content/schema';
import { reducedMotion, useStore } from '../../store';
import { useBattle } from '../BattleContext';
import { Particles } from './effects/Particles';
import styles from './SeasonLayer.module.css';

/** What drifts over the table in each season. */
const WEATHER: Record<Season, AmbientSpec> = {
  spring: { effect: 'particles', sprite: 'petal', count: 14, area: { x: [0, 1], y: [0, 0.35] } },
  summer: { effect: 'particles', sprite: 'firefly', count: 12, color: '#ffd35a' },
  autumn: { effect: 'particles', sprite: 'leaf', count: 12, area: { x: [0, 1], y: [0, 0.35] } },
  winter: { effect: 'particles', sprite: 'snow', count: 26, area: { x: [0, 1], y: [0, 0.4] } },
};

/**
 * The season of the mage who keeps the Wheel of the Year (yours if you both do), painted over
 * the battlefield: a color grade and its weather. A new season cross-fades in over the old one.
 */
export function SeasonLayer() {
  const { me, opp } = useBattle();
  const still = useStore((s) => reducedMotion(s.settings));
  const season = (me.season ?? opp.season)?.current;
  if (!season) return null;
  return (
    <div className={styles.layer} aria-hidden>
      <AnimatePresence>
        <motion.div
          key={season}
          className={styles.season}
          data-season={season}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: still ? 0 : 1.6, ease: 'easeInOut' }}
        >
          <div className={styles.tint} />
          {!still && (
            <div className={styles.weather}>
              <Particles spec={WEATHER[season]} light="" />
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
