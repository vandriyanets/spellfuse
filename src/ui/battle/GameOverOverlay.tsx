import { Combine, FlaskConical, Hourglass, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { ARENA_MAX_WINS } from '../../modes/arena';
import { RunLives } from '../components/run/RunLives';
import { RunTrail } from '../components/run/RunTrail';
import { GameButton } from '../kit';
import { db, HUMAN, useStore } from '../store';
import { useBattle } from './BattleContext';
import styles from './GameOverOverlay.module.css';
import { Crest, Motes } from './gameover/Crest';

/** Entrances after the curtain falls: crest, banner, then the details one by one. */
const after = (delay: number) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.4, delay },
});

/** Victory / Defeat / Draw: your mage's crest, a banner, match stats, the arena road, and what next. */
export function GameOverOverlay() {
  const { t } = useTranslation();
  const { battle } = useBattle();
  const arena = useStore((s) => s.arena);
  if (!battle.result) return null;
  const { leaveBattle, startBattle } = useStore.getState();
  const result = battle.result;
  const player = battle.game.players[HUMAN];
  const hero = db.heroes.get(player.heroId)!;
  const { stats } = player;
  const turns = Math.ceil(battle.game.turn / 2);
  const run = battle.config.mode === 'arena' ? arena : null;
  const runOver = run?.status === 'done';
  const chips = [
    { Icon: Hourglass, n: turns, label: t('over.turns') },
    { Icon: Combine, n: stats.fusions, label: t('over.fusions') },
    { Icon: FlaskConical, n: stats.infusions, label: t('over.infusions') },
    { Icon: Sparkles, n: stats.glyphsFired, label: t('over.glyphs') },
  ];
  return (
    <div className={styles.overlay} data-result={result} data-testid="game-over">
      <Motes result={result} />
      <div className={styles.content}>
        <Crest hero={hero} result={result} />
        <motion.h1
          className={styles.title}
          initial={{ scale: 1.7, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.7, duration: 0.45, ease: [0.2, 1.3, 0.4, 1] }}
        >
          {t(`over.${result}`)}
        </motion.h1>
        <motion.p className={styles.line} {...after(0.95)}>
          {t(`over.line_${result}`)}
        </motion.p>
        <motion.ul
          className={styles.stats}
          aria-label={t('over.stats', {
            turns,
            fusions: stats.fusions,
            infusions: stats.infusions,
            glyphs: stats.glyphsFired,
          })}
          {...after(1.05)}
        >
          {chips.map(({ Icon, n, label }) => (
            <li key={label}>
              <Icon size="1.05em" aria-hidden />
              <span>{label}</span>
              <b>{n}</b>
            </li>
          ))}
        </motion.ul>
        {run?.hero && (
          <motion.div className={styles.run} {...after(1.15)}>
            {runOver && (
              <div className={styles.runOver}>
                {run.wins >= ARENA_MAX_WINS ? t('arena.championRun') : t('arena.runOver')}
              </div>
            )}
            <RunTrail
              run={run}
              heroId={run.hero.heroId}
              fresh={result === 'win'}
              active={!runOver}
              size="sm"
            />
            <RunLives run={run} fresh={result !== 'win'} />
          </motion.div>
        )}
        <motion.div className={styles.actions} {...after(1.3)}>
          {run ? (
            <GameButton onClick={leaveBattle}>{t('over.backToArena')}</GameButton>
          ) : (
            <>
              <GameButton onClick={() => startBattle(battle.config)}>{t('over.rematch')}</GameButton>
              <GameButton tone="glass" onClick={leaveBattle}>
                {t('over.menu')}
              </GameButton>
            </>
          )}
        </motion.div>
      </div>
    </div>
  );
}
