import type { AmbientSpec, BoardDef } from '../../../content/schema';
import { reducedMotion, useStore } from '../../store';
import styles from './Board.module.css';
import { EFFECTS } from './effects/registry';
import { useSpawner } from './useSpawner';

/** An event effect: keeps spawning its instances after random pauses. */
function EventEffect({ spec }: { spec: AmbientSpec }) {
  const entry = EFFECTS[spec.effect];
  const { alive, done } = useSpawner(spec, entry.kind === 'event' ? entry.maxAlive : 1);
  if (entry.kind !== 'event') return null;
  const { Instance } = entry;
  return (
    <>
      {alive.map((s) => (
        <Instance key={s.id} spec={spec} onDone={() => done(s.id)} />
      ))}
    </>
  );
}

/** The living part of a battlefield: everything in its `ambient` list. Off with Reduce motion. */
export function AmbientLayer({ board }: { board: BoardDef }) {
  const still = useStore((s) => reducedMotion(s.settings));
  if (still) return null;
  return (
    <div className={styles.ambient} aria-hidden>
      {board.ambient.map((spec, i) => {
        const entry = EFFECTS[spec.effect];
        return entry.kind === 'steady' ? (
          <entry.Component key={i} spec={spec} light={board.palette.light} />
        ) : (
          <EventEffect key={i} spec={spec} />
        );
      })}
    </div>
  );
}
