import { useId } from 'react';
import { heroOf } from '../../content/db';
import { pickSpecOf } from '../../engine';
import type { PlayerState } from '../../engine/types';
import { CardArt } from '../components/card/CardArt';
import { flag } from '../kit';
import { db, useStore } from '../store';
import { startAimDrag } from './aim/startAimDrag';
import { useBattle } from './BattleContext';
import { hasTargets } from './chips';
import styles from './HeroPowerButton.module.css';
import { type PowerStatus, PowerTip } from './PowerTip';

/** Why your hero power can or can't be used right now. */
function usePowerStatus(): PowerStatus {
  const { game, me, myTurn } = useBattle();
  const hero = heroOf(db, me.heroId);
  if (me.heroPowerUsed) {
    return 'used';
  }
  if (!myTurn) {
    return 'wait';
  }
  if (me.mana < db.rules.heroPowerCost) {
    return 'noMana';
  }
  if (!hasTargets(game, hero.power.effects, 'power')) {
    return 'noTarget';
  }
  return 'ready';
}

/** Whether your hero power can be used right now. */
export const usePowerReady = () => usePowerStatus() === 'ready';

/**
 * A hero power medallion with its name underneath and a description card on hover / focus.
 * Yours is usable (and previews its cost on the mana bar); the opponent's is read-only.
 */
export function HeroPower({ player, enemy }: { player: PlayerState; enemy?: boolean }) {
  const { draft, setCostPreview } = useBattle();
  const mine = usePowerStatus();
  const tipId = useId();
  const hero = heroOf(db, player.heroId);
  const cost = db.rules.heroPowerCost;
  const enemyStatus: PowerStatus | null = player.heroPowerUsed ? 'used' : null;
  const status = enemy ? enemyStatus : mine;
  const usable = !enemy && status === 'ready' && !draft;
  // A targeted power can also be dragged straight onto its target.
  const aimable = (usable || (!enemy && draft?.kind === 'heroPower')) && !!pickSpecOf(hero.power.effects);
  const preview = (shown: boolean) => !enemy && setCostPreview(shown ? cost : null);
  return (
    <div className={styles.wrap} data-el={hero.element} data-side={enemy ? 'top' : 'bottom'}>
      <button
        type="button"
        className={styles.power}
        data-testid={enemy ? undefined : 'hero-power'}
        data-enemy={flag(enemy)}
        data-ready={flag(usable)}
        data-used={flag(player.heroPowerUsed)}
        data-aimable={flag(aimable)}
        aria-disabled={!usable}
        aria-label={`${hero.power.name} (${cost})`}
        aria-describedby={tipId}
        onClick={() => usable && useStore.getState().beginDraft({ kind: 'heroPower' })}
        onPointerDown={aimable ? (event) => startAimDrag(event, { kind: 'heroPower' }) : undefined}
        onPointerEnter={() => preview(true)}
        onPointerLeave={() => preview(false)}
        onFocus={() => preview(true)}
        onBlur={() => preview(false)}
      >
        <CardArt
          className={styles.art}
          image={hero.power.art.image}
          name={hero.power.name}
          element={hero.element}
          size="hero"
          compact
        />
        <span className={styles.cost}>{cost}</span>
      </button>
      <span className={styles.name}>{hero.power.name}</span>
      <PowerTip id={tipId} player={player} enemy={enemy} status={status} />
    </div>
  );
}
