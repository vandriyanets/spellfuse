import { useTranslation } from 'react-i18next';
import { canAttack, canHeroAttack } from '../../engine';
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
  const { opp, isCand, clickHero, setHover } = useBattle();
  const heroSize = useStore((s) => s.settings.heroSize);
  return (
    <div className={`${styles.side} ${styles.top}`} data-testid="opponent-row" data-hero-size={heroSize}>
      <HeroView
        player={opp}
        candidate={isCand({ kind: 'hero', player: AI })}
        onClick={() => clickHero(AI)}
        onHover={setHover}
      />
      <HeroPower player={opp} enemy />
      {opp.season && <SeasonDial wheel={opp.season} enemy />}
      <GlyphSlots player={opp} hidden />
      <div className={styles.spacer} />
      <div className={styles.oppHand} role="img" aria-label={t('battle.enemyHand', { n: opp.hand.length })}>
        {opp.hand.map((c) => (
          <span key={c.uid} className={styles.cardBack} />
        ))}
      </div>
      <ManaBar player={opp} compact />
    </div>
  );
}

/** Your hero, hero power, glyphs, mana and the End turn button. */
export function PlayerRow() {
  const { t } = useTranslation();
  const { battle, game, me, myTurn, draft, selected, costPreview, isCand, clickHero, setHover } = useBattle();
  const powerReady = usePowerReady();
  const heroSize = useStore((s) => s.settings.heroSize);
  // Preview what the pointed-at (or selected) hand card / hero power would cost.
  const chosen = selected != null ? me.hand.find((c) => c.uid === selected) : undefined;
  const preview = myTurn && !draft ? (costPreview ?? (chosen ? handCost(game, chosen) : null)) : null;
  const heroReady = myTurn && !draft && canHeroAttack(game, HUMAN);
  const anyMove =
    myTurn &&
    (me.hand.some((c) => isPlayable(game, c)) ||
      me.board.some((u) => canAttack(game, u)) ||
      powerReady ||
      heroReady);
  return (
    <div className={`${styles.side} ${styles.bottom}`} data-hero-size={heroSize}>
      <HeroView
        player={me}
        candidate={isCand({ kind: 'hero', player: HUMAN })}
        canAttack={heroReady}
        selected={draft?.kind === 'heroAttack'}
        onClick={() => clickHero(HUMAN)}
        onPointerDown={
          heroReady || draft?.kind === 'heroAttack'
            ? (e) => startAimDrag(e, { kind: 'heroAttack' })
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
