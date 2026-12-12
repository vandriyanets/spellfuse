import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DIFFICULTIES, type Difficulty } from '../../../ai';
import { ARENA_MAX_LOSSES, ARENA_MAX_WINS, type ArenaRun } from '../../../modes/arena';
import { Button, Muted, Panel, Row, Segmented } from '../../kit';
import { useStore } from '../../store';
import styles from './Arena.module.css';
import { RunHistory } from './RunRecord';

/** Start a new run (and show the result of the last one). */
export function ArenaStart({ finished }: { finished: ArenaRun | null }) {
  const { t } = useTranslation();
  const best = useStore((s) => s.arenaBest);
  const [difficulty, setDifficulty] = useState<Difficulty>('normal');
  return (
    <>
      {finished && (
        <Panel padded style={{ marginBottom: 18 }}>
          <h2 className={styles.title}>{t('arena.finished', { w: finished.wins, l: finished.losses })}</h2>
          <RunHistory history={finished.history} />
        </Panel>
      )}
      <Panel padded>
        <p>{t('arena.intro', { w: ARENA_MAX_WINS, l: ARENA_MAX_LOSSES })}</p>
        <Muted>{t('arena.best', { n: best })}</Muted>
        <Row style={{ marginTop: 12 }}>
          <Segmented
            label={t('quick.difficulty')}
            value={difficulty}
            onChange={setDifficulty}
            options={DIFFICULTIES.map((d) => ({ value: d, label: t(`difficulty.${d}`) }))}
          />
          <Button variant="primary" onClick={() => useStore.getState().arenaStart(difficulty)}>
            {t('arena.start')}
          </Button>
        </Row>
      </Panel>
    </>
  );
}
