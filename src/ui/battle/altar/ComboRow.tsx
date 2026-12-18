import type { Element } from '../../../content/schema';
import { ElementIcon } from '../../components/card/ElementIcon';
import { db, useStore } from '../../store';
import type { AltarCombo } from './altarQueries';
import styles from './ComboRow.module.css';

/** Two overlapping element medallions: the Altar's element + the partner's. */
function Pair({ altar, partner }: { altar: Element; partner: Element }) {
  return (
    <span className={styles.pair} aria-hidden>
      <span data-el={altar}>
        <ElementIcon element={altar} />
      </span>
      <span data-el={partner}>
        <ElementIcon element={partner} />
      </span>
    </span>
  );
}

interface Props {
  combo: AltarCombo;
  altar: Element;
  name: string;
  text: string;
  /** Pointing at the row lights its spells in your hand. */
  onPoint: (pointing: boolean) => void;
}

/** A Reaction your hand can make now; click one of its spells to pick it. */
export function ComboRow({ combo, altar, name, text, onPoint }: Props) {
  return (
    <li
      className={styles.row}
      data-el={combo.partner}
      onPointerEnter={() => onPoint(true)}
      onPointerLeave={() => onPoint(false)}
    >
      <Pair altar={altar} partner={combo.partner} />
      <div className={styles.what}>
        <div className={styles.line}>
          <b>{name}</b>
          {combo.ready.map(({ inst, cost }) => {
            const def = db.cards.get(inst.cardId);
            return (
              <button
                key={inst.uid}
                type="button"
                className={styles.card}
                data-el={def?.element}
                onClick={() => useStore.getState().selectCard(inst.uid)}
                onFocus={() => onPoint(true)}
                onBlur={() => onPoint(false)}
              >
                {def && <ElementIcon element={def.element} />}
                {def?.name}
                <span className={styles.gem}>{cost}</span>
              </button>
            );
          })}
        </div>
        <small>{text}</small>
      </div>
    </li>
  );
}
