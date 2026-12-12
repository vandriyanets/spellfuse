import type { HeroDef } from '../../content/schema';
import { CardArt } from './card/CardArt';
import styles from './MiniPortrait.module.css';

/** A round hero portrait (art or text placeholder). */
export function MiniPortrait({ hero, size = 64, large }: { hero: HeroDef; size?: number; large?: boolean }) {
  return (
    <div className={styles.portrait} data-el={hero.element} style={{ width: size, height: size }}>
      <CardArt
        className={styles.art}
        image={hero.art.image}
        name={hero.name}
        element={hero.element}
        size={large ? 'hero' : 'unit'}
      />
    </div>
  );
}
