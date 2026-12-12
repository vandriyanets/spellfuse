import { Shuffle } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DIFFICULTIES, type Difficulty } from '../../../ai';
import type { DeckDef } from '../../../content/schema';
import { PickButton, PickGrid } from '../../components/PickButton';
import { Button, Muted, Page, Row, Segmented } from '../../kit';
import { type DeckChoice, db, useStore } from '../../store';
import { DeckPick } from './DeckPick';

const choice = (d: DeckDef): DeckChoice => ({
  heroId: d.hero,
  secondary: d.secondary,
  cards: d.cards,
  name: d.name,
});

/** Pick your starter deck, the opponent and the difficulty. */
export function QuickMatch() {
  const { t } = useTranslation();
  const { go, startBattle } = useStore.getState();
  const [mine, setMine] = useState(db.decks[0]!.id);
  const [theirs, setTheirs] = useState<string>('random');
  const [difficulty, setDifficulty] = useState<Difficulty>('normal');
  const play = () => {
    const me = db.decks.find((d) => d.id === mine)!;
    const pool = db.decks.filter((d) => d.id !== mine);
    const opp =
      theirs === 'random'
        ? pool[Math.floor(Math.random() * pool.length)]!
        : db.decks.find((d) => d.id === theirs)!;
    startBattle({ mode: 'quick', difficulty, player: choice(me), opponent: choice(opp) });
  };
  return (
    <Page title={t('quick.title')} onBack={() => go('menu')}>
      <h2>{t('quick.yourDeck')}</h2>
      <PickGrid>
        {db.decks.map((d) => (
          <DeckPick key={d.id} deck={d} pressed={mine === d.id} onClick={() => setMine(d.id)} />
        ))}
      </PickGrid>
      <h2>{t('quick.opponent')}</h2>
      <PickGrid>
        <PickButton
          title={t('quick.random')}
          sub={t('quick.randomHelp')}
          icon={<Shuffle size={28} />}
          pressed={theirs === 'random'}
          onClick={() => setTheirs('random')}
        />
        {db.decks.map((d) => (
          <DeckPick key={d.id} deck={d} pressed={theirs === d.id} onClick={() => setTheirs(d.id)} />
        ))}
      </PickGrid>
      <h2>{t('quick.difficulty')}</h2>
      <Row>
        <Segmented
          label={t('quick.difficulty')}
          value={difficulty}
          onChange={setDifficulty}
          options={DIFFICULTIES.map((d) => ({ value: d, label: t(`difficulty.${d}`) }))}
        />
        <Muted style={{ margin: 0 }}>{t(`difficulty.${difficulty}Help`)}</Muted>
      </Row>
      <div style={{ marginTop: 24 }}>
        <Button variant="primary" size="lg" onClick={play}>
          {t('quick.play')}
        </Button>
      </div>
    </Page>
  );
}
