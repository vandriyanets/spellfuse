import { motion } from 'motion/react';
import { cardOf } from '../../../content/db';
import type { Element } from '../../../content/schema';
import { CardView } from '../../components/card/CardView';
import { TiltCard } from '../../components/TiltCard';
import { db } from '../../store';
import styles from './Arena.module.css';
import { DEAL } from './deal';
import { optionState } from './usePick';

export interface DraftOfferProps {
  id: string;
  slot: number;
  /** Where the card flies if it is picked (see Deal). */
  flight: { x: number; y: number };
  taking: number | null;
  onPick: (slot: number) => void;
  /** The hovered card and its element, or nulls when the pointer leaves. */
  onHover: (id: string | null, element?: Element) => void;
  slotRef: (element: HTMLDivElement | null) => void;
}

/** One of the three offered cards: dealt in, tilts under the pointer, flies to the tray when picked. */
export function DraftOffer({ id, slot, flight, taking, onPick, onHover, slotRef }: DraftOfferProps) {
  const def = cardOf(db, id);
  return (
    <motion.div
      ref={slotRef}
      className={styles.option}
      custom={{ slot, ...flight }}
      variants={DEAL}
      initial="hidden"
      animate={optionState(taking, slot, 'taken')}
    >
      <TiltCard
        element={def.element}
        disabled={taking !== null}
        lit={taking === slot}
        onHoverChange={(hovered) => {
          if (taking === null) {
            onHover(hovered ? id : null, hovered ? def.element : undefined);
          }
        }}
      >
        <CardView def={def} size="lg" flavor onClick={() => onPick(slot)} />
      </TiltCard>
      <kbd className={styles.key}>{slot + 1}</kbd>
    </motion.div>
  );
}
