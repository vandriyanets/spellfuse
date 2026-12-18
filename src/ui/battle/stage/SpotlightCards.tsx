import { Hexagon } from 'lucide-react';
import { motion } from 'motion/react';
import { effectsText } from '../../../content/text';
import { CardView } from '../../components/card/CardView';
import { MiniPortrait } from '../../components/MiniPortrait';
import { db, type HistoryEntry } from '../../store';
import styles from './SpotlightCards.module.css';

/** Each spell swings in from its side (px, degrees), overlapping the other a little as they meet. */
const SWING = {
  fromPx: 150,
  fromTiltDeg: 28,
  overlapPx: 26,
  restTiltDeg: 7,
  spring: { type: 'spring', stiffness: 240, damping: 15, delay: 0.08 },
} as const;
/** The flash where they collide: grows past the cards and fades. */
const FLASH = { startScale: 0.2, peakScale: 1.6, endScale: 2.2, delay: 0.3, seconds: 0.6 } as const;

const swing = (direction: 1 | -1) => ({
  initial: { x: direction * SWING.fromPx, rotate: direction * SWING.fromTiltDeg },
  animate: { x: direction * -SWING.overlapPx, rotate: direction * SWING.restTiltDeg },
  transition: SWING.spring,
});

/** Two spells swing in from either side and collide in a flash. */
function Fusion({ first, second }: { first: string; second: string }) {
  const firstDef = db.cards.get(first);
  const secondDef = db.cards.get(second);
  if (!firstDef || !secondDef) {
    return null;
  }
  return (
    <div className={styles.fusion}>
      <motion.div {...swing(-1)}>
        <CardView def={firstDef} size="md" />
      </motion.div>
      <motion.div {...swing(1)}>
        <CardView def={secondDef} size="md" />
      </motion.div>
      <motion.div
        className={styles.flash}
        initial={{ opacity: 0, scale: FLASH.startScale }}
        animate={{ opacity: [0, 1, 0], scale: [FLASH.startScale, FLASH.peakScale, FLASH.endScale] }}
        transition={{ delay: FLASH.delay, duration: FLASH.seconds }}
      />
    </div>
  );
}

/** The card(s) of a spotlighted move, laid out for the kind of move it was. */
export function SpotlightCards({ entry }: { entry: HistoryEntry }) {
  const [first, second] = entry.cards;
  if (entry.kind === 'fusion' && first && second) {
    return <Fusion first={first} second={second} />;
  }
  if (entry.kind === 'power') {
    const hero = db.heroes.get(entry.heroId ?? '');
    if (!hero) {
      return null;
    }
    return (
      <div className={styles.power}>
        <MiniPortrait hero={hero} size={150} large />
        <div className={styles.powerText}>
          <b>{hero.power.name}</b>
          <p>{effectsText(db, hero.power.effects)}</p>
        </div>
      </div>
    );
  }
  const def = entry.cards[0] ? db.cards.get(entry.cards[0]) : undefined;
  if (!def) {
    return (
      <div className={styles.cardBack}>
        <Hexagon size={64} />
      </div>
    );
  }
  return <CardView def={def} size="md" />;
}
