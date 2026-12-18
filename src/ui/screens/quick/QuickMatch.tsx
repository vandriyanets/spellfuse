import { Shuffle } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DIFFICULTIES, type Difficulty } from '../../../ai';
import type { DeckDef } from '../../../content/schema';
import { PickButton, PickGrid } from '../../components/PickButton';
import { Button, Muted, Page, Row, Segmented } from '../../kit';
import { type DeckChoice, db, useStore } from '../../store';
import { DeckPick } from './DeckPick';
import styles from './QuickMatch.module.css';

const choice = (deck: DeckDef): DeckChoice => ({
  heroId: deck.hero,
  secondary: deck.secondary,
  cards: deck.cards,
  name: deck.name,
});

const RANDOM = 'random';

/** The opponent's deck: the one picked, or any deck but yours. */
function opponentDeck(mine: string, theirs: string): DeckDef | undefined {
  if (theirs !== RANDOM) {
    return db.decks.find((deck) => deck.id === theirs);
  }
  const pool = db.decks.filter((deck) => deck.id !== mine);
  return pool[Math.floor(Math.random() * pool.length)];
}

/** Pick your starter deck, the opponent and the difficulty. */
export function QuickMatch() {
  const { t } = useTranslation();
  const { goTo, startBattle } = useStore.getState();
  const [mine, setMine] = useState(db.decks[0]?.id ?? '');
  const [theirs, setTheirs] = useState<string>(RANDOM);
  const [difficulty, setDifficulty] = useState<Difficulty>('normal');
  const play = () => {
    const ownDeck = db.decks.find((deck) => deck.id === mine);
    const foeDeck = opponentDeck(mine, theirs);
    if (ownDeck && foeDeck) {
      startBattle({ mode: 'quick', difficulty, player: choice(ownDeck), opponent: choice(foeDeck) });
    }
  };
  return (
    <Page title={t('quick.title')} onBack={() => goTo('menu')}>
      <h2>{t('quick.yourDeck')}</h2>
      <PickGrid>
        {db.decks.map((deck) => (
          <DeckPick key={deck.id} deck={deck} pressed={mine === deck.id} onClick={() => setMine(deck.id)} />
        ))}
      </PickGrid>
      <h2>{t('quick.opponent')}</h2>
      <PickGrid>
        <PickButton
          title={t('quick.random')}
          sub={t('quick.randomHelp')}
          icon={<Shuffle size={28} />}
          pressed={theirs === RANDOM}
          onClick={() => setTheirs(RANDOM)}
        />
        {db.decks.map((deck) => (
          <DeckPick
            key={deck.id}
            deck={deck}
            pressed={theirs === deck.id}
            onClick={() => setTheirs(deck.id)}
          />
        ))}
      </PickGrid>
      <h2>{t('quick.difficulty')}</h2>
      <Row>
        <Segmented
          label={t('quick.difficulty')}
          value={difficulty}
          onChange={setDifficulty}
          options={DIFFICULTIES.map((level) => ({
            value: level,
            label: t(`difficulty.${level}`),
          }))}
        />
        <Muted className={styles.help}>{t(`difficulty.${difficulty}Help`)}</Muted>
      </Row>
      <div className={styles.play}>
        <Button variant="primary" size="lg" onClick={play}>
          {t('quick.play')}
        </Button>
      </div>
    </Page>
  );
}
