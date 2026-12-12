import { useTranslation } from 'react-i18next';
import { Button, Muted, Overlay, Row } from '../kit';
import { HUMAN, useStore } from '../store';
import { useBattle } from './BattleContext';

/** Victory / Defeat / Draw with stats, rematch and exit. */
export function GameOverOverlay() {
  const { t } = useTranslation();
  const { battle } = useBattle();
  const arena = useStore((s) => s.arena);
  if (!battle.result) return null;
  const { leaveBattle, startBattle } = useStore.getState();
  const stats = battle.game.players[HUMAN].stats;
  const won = battle.result === 'win';
  const arenaMode = battle.config.mode === 'arena';
  return (
    <Overlay pop testId="game-over">
      <h1 style={{ margin: 0, color: won ? 'var(--good)' : 'var(--bad)' }}>
        {won ? t('over.win') : battle.result === 'draw' ? t('over.draw') : t('over.loss')}
      </h1>
      <Muted>
        {t('over.stats', {
          turns: Math.ceil(battle.game.turn / 2),
          fusions: stats.fusions,
          infusions: stats.infusions,
          glyphs: stats.glyphsFired,
        })}
      </Muted>
      {arenaMode && arena && <p>{t('over.arenaRecord', { w: arena.wins, l: arena.losses })}</p>}
      <Row style={{ justifyContent: 'center' }}>
        {!arenaMode && (
          <Button variant="primary" onClick={() => startBattle(battle.config)}>
            {t('over.rematch')}
          </Button>
        )}
        <Button onClick={leaveBattle}>{arenaMode ? t('over.backToArena') : t('over.menu')}</Button>
      </Row>
    </Overlay>
  );
}
