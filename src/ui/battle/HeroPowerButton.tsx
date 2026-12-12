import { effectsText } from '../../content/text';
import { ElementIcon } from '../components/card/ElementIcon';
import { flag } from '../kit';
import { db, HUMAN, useStore } from '../store';
import { useBattle } from './BattleContext';
import { hasTargets } from './chips';
import styles from './HeroPowerButton.module.css';

/** Whether your hero power can be used right now. */
export function usePowerReady() {
  const { game, me, myTurn } = useBattle();
  const hero = db.heroes.get(me.heroId)!;
  return (
    myTurn &&
    !me.heroPowerUsed &&
    me.mana >= db.rules.heroPowerCost &&
    hasTargets(game, hero.power.effects, 'power')
  );
}

export function HeroPowerButton() {
  const { game, draft } = useBattle();
  const ready = usePowerReady();
  const hero = db.heroes.get(game.players[HUMAN].heroId)!;
  const cost = db.rules.heroPowerCost;
  return (
    <button
      type="button"
      className={styles.power}
      data-el={hero.element}
      data-ready={flag(ready && !draft)}
      disabled={!ready || !!draft}
      onClick={() => useStore.getState().beginDraft({ kind: 'heroPower' })}
      title={`${hero.power.name} (${cost}): ${effectsText(db, hero.power.effects)}`}
      aria-label={`${hero.power.name} (${cost})`}
    >
      <ElementIcon element={hero.element} size={26} />
      <span className={styles.cost}>{cost}</span>
    </button>
  );
}
