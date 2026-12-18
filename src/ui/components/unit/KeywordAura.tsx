import type { Unit } from '../../../engine/types';
import { flag } from '../../kit';
import { Heartbeat, SightBrackets, SteelShield, WindStreaks } from './auraShapes';
import styles from './KeywordAura.module.css';
import { CornerWeb, SilkWrap } from './silkShapes';

/**
 * What a unit is, shown behind it: a steel shield for Guardian, silk threads for Cocoon, a beating heart for Lifebond,
 * mist for Elusive, sun rays once Ascended, orbiting sparks for Attunement, and a soft green
 * glow while it can still attack. Sits under every unit on the lane (z-index -1), so it shows
 * around the edges; see KeywordOverlay for what is drawn over the card.
 */
export function KeywordAura({ unit, ready, enemy }: { unit: Unit; ready?: boolean; enemy?: boolean }) {
  const has = (keyword: Unit['keywords'][number]) => unit.keywords.includes(keyword);
  return (
    <div className={styles.auras} data-enemy={flag(enemy)} aria-hidden>
      {unit.ascended && <div className={styles.rays} />}
      {ready && <div className={styles.ready} />}
      {has('lifebond') && <Heartbeat />}
      {has('guardian') && <SteelShield />}
      {has('cocoon') && <SilkWrap />}
      {has('elusive') && (
        <div className={styles.mist}>
          <span />
          <span />
          <span />
        </div>
      )}
      {unit.attunement > 0 && (
        <div className={styles.orbit}>
          <span />
          <span />
          <span />
        </div>
      )}
    </div>
  );
}

/** Drawn over the card's art: wind past a Swift unit, sight brackets on a Ranged one, a Web's cobweb. */
export function KeywordOverlay({ unit, enemy }: { unit: Unit; enemy?: boolean }) {
  const swift = unit.keywords.includes('swift');
  const ranged = unit.keywords.includes('ranged');
  const web = unit.keywords.includes('web');
  if (!swift && !ranged && !web) {
    return null;
  }
  return (
    <div className={styles.front} data-enemy={flag(enemy)} aria-hidden>
      {swift && <WindStreaks />}
      {ranged && <SightBrackets />}
      {web && <CornerWeb />}
    </div>
  );
}
