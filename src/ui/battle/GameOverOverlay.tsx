import { Combine, FlaskConical, Hourglass, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { heroOf } from '../../content/db';
import { roundOf } from '../../engine';
import { ARENA_MAX_WINS } from '../../modes/arena';
import { RunLives } from '../components/run/RunLives';
import { RunTrail } from '../components/run/RunTrail';
import { GameButton } from '../kit';
import { EASE_BOUNCE } from '../motion';
import { db, HUMAN, useStore } from '../store';
import { useBattle } from './BattleContext';
import styles from './GameOverOverlay.module.css';
import { Crest, Motes } from './gameover/Crest';

/** When each part appears after the curtain falls (seconds): the title, then the details one by one. */
const REVEAL_DELAY = { title: 0.7, line: 0.95, stats: 1.05, run: 1.15, actions: 1.3 } as const;
const TITLE_LAND_SECONDS = 0.45;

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
  const arena = useStore((state) => state.arena);
  if (!battle.result) {
    return null;
  }
  const { leaveBattle, startBattle } = useStore.getState();
  const result = battle.result;
  const player = battle.game.players[HUMAN];
  const hero = heroOf(db, player.heroId);
  const { stats } = player;
  const turns = roundOf(battle.game.turn);
  const run = battle.config.mode === 'arena' ? arena : null;
  const runOver = run?.status === 'done';
  const chips = [
    { Icon: Hourglass, value: turns, label: t('over.turns') },
    { Icon: Combine, value: stats.fusions, label: t('over.fusions') },
    { Icon: FlaskConical, value: stats.infusions, label: t('over.infusions') },
    { Icon: Sparkles, value: stats.glyphsFired, label: t('over.glyphs') },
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
          transition={{ delay: REVEAL_DELAY.title, duration: TITLE_LAND_SECONDS, ease: EASE_BOUNCE }}
        >
          {t(`over.${result}`)}
        </motion.h1>
        <motion.p className={styles.line} {...after(REVEAL_DELAY.line)}>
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
          {...after(REVEAL_DELAY.stats)}
        >
          {chips.map(({ Icon, value, label }) => (
            <li key={label}>
              <Icon size="1.05em" aria-hidden />
              <span>{label}</span>
              <b>{value}</b>
            </li>
          ))}
        </motion.ul>
        {run?.hero && (
          <motion.div className={styles.run} {...after(REVEAL_DELAY.run)}>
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
        <motion.div className={styles.actions} {...after(REVEAL_DELAY.actions)}>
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
