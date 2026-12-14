import type { CSSProperties } from 'react';
import type { BoardDef } from '../../../content/schema';
import { artUrl } from '../../components/card/CardArt';
import { AmbientLayer } from './AmbientLayer';
import styles from './Board.module.css';

/** CSS variables for the battle screen (table and sidebar), from the field's palette and painting. */
export function boardStyle(board: BoardDef): CSSProperties {
  return {
    '--board-art': board.art ? `url("${artUrl(board.art.image)}")` : 'none',
    '--board-table': board.palette.table,
    '--board-line': board.palette.line,
    '--board-dim': board.palette.dim,
  } as CSSProperties;
}

/**
 * The battlefield under the table: its painting (dimmed so cards stay readable), its living
 * ambience, and its name, shown for a moment when the battle starts.
 */
export function BoardLayer({ board }: { board: BoardDef }) {
  return (
    <>
      {board.art && (
        <div className={styles.backdrop} aria-hidden>
          <img src={artUrl(board.art.image)} alt="" draggable={false} />
        </div>
      )}
      <AmbientLayer board={board} />
      <div className={styles.caption} data-testid="board-name">
        {board.name}
      </div>
    </>
  );
}
