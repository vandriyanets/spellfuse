import { useTranslation } from 'react-i18next';
import { canAttack } from '../../engine';
import { HeroView } from '../components/hero/HeroView';
import { ManaBar } from '../components/ManaBar';
import { Button, flag } from '../kit';
import { AI, HUMAN, useStore } from '../store';
import { useBattle } from './BattleContext';
import { isPlayable } from './chips';
import { GlyphSlots } from './GlyphSlots';
import { HeroPowerButton, usePowerReady } from './HeroPowerButton';
import styles from './Rows.module.css';

/** The opponent's hero, face-down glyphs, hand size and mana. */
export function OpponentRow() {
  const { t } = useTranslation();
  const { opp, isCand, clickHero } = useBattle();
  return (
    <div className={`${styles.side} ${styles.top}`} data-testid="opponent-row">
      <HeroView player={opp} candidate={isCand({ kind: 'hero', player: AI })} onClick={() => clickHero(AI)} />
      <GlyphSlots player={opp} hidden />
      <div className={styles.spacer} />
      <div className={styles.oppHand} role="img" aria-label={t('battle.enemyHand', { n: opp.hand.length })}>
        {opp.hand.map((c) => (
          <span key={c.uid} className={styles.cardBack} />
        ))}
      </div>
      <ManaBar player={opp} />
    </div>
  );
}

/** Your hero, hero power, glyphs, mana and the End turn button. */
export function PlayerRow() {
  const { t } = useTranslation();
  const { battle, game, me, myTurn, draft, isCand, clickHero, setHover } = useBattle();
  const powerReady = usePowerReady();
  const anyMove =
    myTurn &&
    (me.hand.some((c) => isPlayable(game, c)) || me.board.some((u) => canAttack(game, u)) || powerReady);
  return (
    <div className={`${styles.side} ${styles.bottom}`}>
      <HeroView
        player={me}
        candidate={isCand({ kind: 'hero', player: HUMAN })}
        onClick={() => clickHero(HUMAN)}
      />
      <HeroPowerButton />
      <GlyphSlots player={me} onHover={setHover} />
      <div className={styles.spacer} />
      {battle.aiThinking && (
        <span className={styles.thinking} data-testid="ai-thinking">
          {t('battle.thinking')}
        </span>
      )}
      <ManaBar player={me} />
      <Button
        variant="primary"
        className={styles.endTurn}
        data-testid="end-turn"
        data-urgent={flag(myTurn && !anyMove && !draft)}
        disabled={!myTurn || !!draft}
        onClick={() => useStore.getState().dispatch({ type: 'endTurn' })}
      >
        {myTurn ? t('battle.endTurn') : t('battle.enemyTurn')}
      </Button>
    </div>
  );
}
