import { useTranslation } from 'react-i18next';
import { canAttack, canHeroAttack, handCardOf } from '../../engine';
import { HeroView } from '../components/hero/HeroView';
import { ManaBar } from '../components/mana/ManaBar';
import { SeasonDial } from '../components/season/SeasonDial';
import { Button, flag } from '../kit';
import { AI, HUMAN, useStore } from '../store';
import { startAimDrag } from './aim/startAimDrag';
import { useBattle } from './BattleContext';
import { handCost, isPlayable } from './chips';
import { GlyphSlots } from './GlyphSlots';
import { HeroPower, usePowerReady } from './HeroPowerButton';
import styles from './Rows.module.css';

/** The opponent's hero, hero power, face-down glyphs, hand size and mana. */
export function OpponentRow() {
  const { t } = useTranslation();
  const { opp, isCandidate, clickHero, setHover } = useBattle();
  const heroSize = useStore((state) => state.settings.heroSize);
  return (
    <div className={`${styles.side} ${styles.top}`} data-testid="opponent-row" data-hero-size={heroSize}>
      <HeroView
        player={opp}
        candidate={isCandidate({ kind: 'hero', player: AI })}
        onClick={() => clickHero(AI)}
        onHover={setHover}
      />
      <HeroPower player={opp} enemy />
      {opp.season && <SeasonDial wheel={opp.season} enemy />}
      <GlyphSlots player={opp} hidden />
      <div className={styles.spacer} />
      <div
        className={styles.oppHand}
        role="img"
        aria-label={t('battle.enemyHand', { value: opp.hand.length })}
      >
        {opp.hand.map((card) => (
          <span key={card.uid} className={styles.cardBack} />
        ))}
      </div>
      <ManaBar player={opp} compact />
    </div>
  );
}

/** Your hero, hero power, glyphs, mana and the End turn button. */
export function PlayerRow() {
  const { t } = useTranslation();
  const { battle, game, me, myTurn, draft, selected, costPreview, isCandidate, clickHero, setHover } =
    useBattle();
  const powerReady = usePowerReady();
  const heroSize = useStore((state) => state.settings.heroSize);
  // Preview what the pointed-at (or selected) hand card / hero power would cost.
  const chosen = handCardOf(me, selected);
  const preview = myTurn && !draft ? (costPreview ?? (chosen ? handCost(game, chosen) : null)) : null;
  const heroReady = myTurn && !draft && canHeroAttack(game, HUMAN);
  const anyMove =
    myTurn &&
    (me.hand.some((card) => isPlayable(game, card)) ||
      me.board.some((unit) => canAttack(game, unit)) ||
      powerReady ||
      heroReady);
  return (
    <div className={`${styles.side} ${styles.bottom}`} data-hero-size={heroSize}>
      <HeroView
        player={me}
        candidate={isCandidate({ kind: 'hero', player: HUMAN })}
        canAttack={heroReady}
        selected={draft?.kind === 'heroAttack'}
        onClick={() => clickHero(HUMAN)}
        onPointerDown={
          heroReady || draft?.kind === 'heroAttack'
            ? (event) => startAimDrag(event, { kind: 'heroAttack' })
            : undefined
        }
        onHover={setHover}
      />
      <HeroPower player={me} />
      {me.season && <SeasonDial wheel={me.season} />}
      <GlyphSlots player={me} onHover={setHover} />
      <div className={styles.spacer} />
      {battle.aiThinking && (
        <span className={styles.thinking} data-testid="ai-thinking">
          {t('battle.thinking')}
        </span>
      )}
      <ManaBar player={me} preview={preview} />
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
