import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ArenaRun } from '../../../modes/arena';
import { CardView } from '../../components/card/CardView';
import { DeckSummary } from '../../components/DeckSummary';
import { Muted, Panel } from '../../kit';
import { db, useStore } from '../../store';
import styles from './Arena.module.css';

/** Pick 1 of 3 cards; the deck summary previews the hovered card. */
export function DraftView({ run }: { run: ArenaRun }) {
  const { t } = useTranslation();
  const [hover, setHover] = useState<string | null>(null);
  const hero = db.heroes.get(run.hero!.heroId)!;
  return (
    <div className={styles.layout}>
      <div>
        <h2>{t('arena.pick', { n: run.picks.length + 1, of: db.rules.deckSize })}</h2>
        <Muted>
          {hero.name} · {t(`rules:element.${hero.element}`)} + {t(`rules:element.${run.hero!.secondary}`)}
        </Muted>
        <div className={styles.offers}>
          {run.offer.map((id) => (
            <CardView
              key={id}
              def={db.cards.get(id)!}
              size="lg"
              flavor
              onClick={() => useStore.getState().arenaPick(id)}
              onMouseEnter={() => setHover(id)}
              onMouseLeave={() => setHover(null)}
            />
          ))}
        </div>
      </div>
      <Panel className={styles.side}>
        <h3>{t('arena.deckSoFar', { n: run.picks.length })}</h3>
        <DeckSummary cards={hover ? [...run.picks, hover] : run.picks} />
      </Panel>
    </div>
  );
}
