import type { CSSProperties } from 'react';
import type { Element } from '../../../content/schema';
import { ElementIcon } from '../../components/card/ElementIcon';
import { flag } from '../../kit';
import { elementColor } from './altarQueries';
import styles from './FuseMark.module.css';

/**
 * On a hand spell that can fuse with the Altar: a ring in both colors of the pair and a pair
 * badge. `strong` while its combination is pointed at in the Altar's list.
 */
export function FuseMark({ altar, element, strong }: { altar: Element; element: Element; strong: boolean }) {
  const colors = { '--el-a': elementColor(altar), '--el-b': elementColor(element) } as CSSProperties;
  return (
    <>
      <span className={styles.ring} data-strong={flag(strong)} style={colors} aria-hidden />
      <span className={styles.badge} style={colors} aria-hidden>
        <ElementIcon element={altar} />
        <ElementIcon element={element} />
      </span>
    </>
  );
}
