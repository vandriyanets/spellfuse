import { useTranslation } from 'react-i18next';
import type { ArenaRun } from '../../../modes/arena';
import { DeckSummary } from '../../components/DeckSummary';
import { Button, Panel, Row } from '../../kit';
import { db, useStore } from '../../store';
import styles from './Arena.module.css';
import { RunHistory } from './RunRecord';

/** Between matches: record, next match, retire, and the drafted deck. */
export function RunHub({ run }: { run: ArenaRun }) {
  const { t } = useTranslation();
  const { arenaPlay, arenaAbandon } = useStore.getState();
  const hero = db.heroes.get(run.hero!.heroId)!;
  return (
    <div className={styles.layout}>
      <Panel padded>
        <h2 className={styles.title}>
          {hero.name} · {t(`rules:element.${hero.element}`)} + {t(`rules:element.${run.hero!.secondary}`)}
        </h2>
        <p>{t('arena.ready', { w: run.wins, l: run.losses })}</p>
        <Row>
          <Button variant="primary" onClick={arenaPlay}>
            {t('arena.play')}
          </Button>
          <Button variant="ghost" onClick={() => window.confirm(t('arena.abandonConfirm')) && arenaAbandon()}>
            {t('arena.abandon')}
          </Button>
        </Row>
        <RunHistory history={run.history} />
      </Panel>
      <Panel className={styles.side}>
        <h3>{t('arena.yourDeck')}</h3>
        <DeckSummary cards={run.picks} />
      </Panel>
    </div>
  );
}
