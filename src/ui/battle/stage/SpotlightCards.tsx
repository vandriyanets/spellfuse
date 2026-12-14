import { Hexagon } from 'lucide-react';
import { motion } from 'motion/react';
import { effectsText } from '../../../content/text';
import { CardView } from '../../components/card/CardView';
import { MiniPortrait } from '../../components/MiniPortrait';
import { db, type HistoryEntry } from '../../store';
import styles from './SpotlightCards.module.css';

/** Two spells swing in from either side and collide in a flash. */
function Fusion({ a, b }: { a: string; b: string }) {
  const A = db.cards.get(a);
  const B = db.cards.get(b);
  if (!A || !B) return null;
  const swing = (dir: 1 | -1) => ({
    initial: { x: dir * 150, rotate: dir * 28 },
    animate: { x: dir * -26, rotate: dir * 7 },
    transition: { type: 'spring' as const, stiffness: 240, damping: 15, delay: 0.08 },
  });
  return (
    <div className={styles.fusion}>
      <motion.div {...swing(-1)}>
        <CardView def={A} size="md" />
      </motion.div>
      <motion.div {...swing(1)}>
        <CardView def={B} size="md" />
      </motion.div>
      <motion.div
        className={styles.flash}
        initial={{ opacity: 0, scale: 0.2 }}
        animate={{ opacity: [0, 1, 0], scale: [0.2, 1.6, 2.2] }}
        transition={{ delay: 0.3, duration: 0.6 }}
      />
    </div>
  );
}

/** The card(s) of a spotlighted move, laid out for the kind of move it was. */
export function SpotlightCards({ entry: e }: { entry: HistoryEntry }) {
  if (e.kind === 'fusion' && e.cards.length === 2) return <Fusion a={e.cards[0]!} b={e.cards[1]!} />;
  if (e.kind === 'power') {
    const hero = db.heroes.get(e.heroId ?? '');
    if (!hero) return null;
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
  const def = e.cards[0] ? db.cards.get(e.cards[0]) : undefined;
  if (!def)
    return (
      <div className={styles.cardBack}>
        <Hexagon size={64} />
      </div>
    );
  return <CardView def={def} size="md" />;
}
