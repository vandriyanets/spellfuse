import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import type { MenuScene } from '../../../content/schema';
import { Particles } from '../../battle/board/effects/Particles';
import { artUrl } from '../../components/card/CardArt';
import { db, reducedMotion, useStore } from '../../store';
import { MENU_DUST_LIGHT } from '../../styles/palette';
import styles from './MenuBackdrop.module.css';

const LAST_KEY = 'spellfuse.menuScene';
/** How long a title scene stays before the next one cross-fades in. */
const SCENE_MS = 40_000;

/** The scene shown last (remembered per browser, if storage works), so the menu opens on it again. */
function savedIndex(): number {
  try {
    const saved = db.menu.findIndex((scene) => scene.id === localStorage.getItem(LAST_KEY));
    return Math.max(0, saved);
  } catch {
    return 0;
  }
}

/** Kept across visits: leaving the menu and coming back shows the same painting. */
let current = savedIndex();

/**
 * The title scene to show. It stays put across visits to the menu and slowly moves on to the
 * next scene, in order, while the menu is open (never on a screen change, so nothing jumps).
 */
export function useMenuScene(): MenuScene | undefined {
  const [index, setIndex] = useState(current);
  useEffect(() => {
    if (db.menu.length < 2) {
      return;
    }
    const timer = setInterval(() => {
      current = (current + 1) % db.menu.length;
      try {
        const scene = db.menu[current];
        if (scene) {
          localStorage.setItem(LAST_KEY, scene.id);
        }
      } catch {}
      setIndex(current);
    }, SCENE_MS);
    return () => clearInterval(timer);
  }, []);
  return db.menu[index];
}

const DUST = { effect: 'particles', sprite: 'mote', count: 14 } as const;

/**
 * The main menu's painting: the current title scene, slowly drifting, with motes of light over it.
 * A new scene cross-fades over the old one (painting and its shade together).
 */
export function MenuBackdrop({ scene }: { scene?: MenuScene }) {
  const still = useStore((state) => reducedMotion(state.settings));
  if (!scene) {
    return null;
  }
  return (
    <div className={styles.backdrop} aria-hidden>
      <AnimatePresence initial={false}>
        <motion.div
          key={scene.id}
          className={styles.layer}
          data-focus={scene.focus}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 3, ease: 'easeInOut' }}
        >
          <img src={artUrl(scene.art.image)} alt="" draggable={false} />
          <div className={styles.shade} />
        </motion.div>
      </AnimatePresence>
      {!still && (
        <div className={styles.dust}>
          <Particles spec={DUST} light={MENU_DUST_LIGHT} />
        </div>
      )}
    </div>
  );
}
