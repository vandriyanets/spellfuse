import { ArrowLeft, Shuffle } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DIFFICULTIES, type Difficulty } from '../../ai/ai';
import type { DeckDef } from '../../content/schema';
import { CardArt } from '../components/CardArt';
import { type DeckChoice, db, useStore } from '../store';

const choice = (d: DeckDef): DeckChoice => ({
  heroId: d.hero,
  secondary: d.secondary,
  cards: d.cards,
  name: d.name,
});

function DeckPick({ deck, pressed, onClick }: { deck: DeckDef; pressed: boolean; onClick: () => void }) {
  const { t } = useTranslation();
  const hero = db.heroes.get(deck.hero)!;
  return (
    <button type="button" className="pick" data-el={hero.element} aria-pressed={pressed} onClick={onClick}>
      <div className="mini-portrait" data-el={hero.element}>
        <CardArt image={hero.art.image} name={hero.name} element={hero.element} size="unit" />
      </div>
      <div>
        <h3>{deck.name}</h3>
        <div className="muted" style={{ fontSize: '0.85rem' }}>
          {hero.name} · {t(`rules:element.${hero.element}`)} + {t(`rules:element.${deck.secondary}`)}
        </div>
        <div style={{ fontSize: '0.85rem', marginTop: 4 }}>{deck.description}</div>
      </div>
    </button>
  );
}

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
    <div className="page">
      <div className="page-head">
        <button
          type="button"
          className="btn small ghost"
          onClick={() => go('menu')}
          aria-label={t('common.back')}
        >
          <ArrowLeft size={18} />
        </button>
        <h1>{t('quick.title')}</h1>
      </div>
      <h2>{t('quick.yourDeck')}</h2>
      <div className="pick-grid">
        {db.decks.map((d) => (
          <DeckPick key={d.id} deck={d} pressed={mine === d.id} onClick={() => setMine(d.id)} />
        ))}
      </div>
      <h2>{t('quick.opponent')}</h2>
      <div className="pick-grid">
        <button
          type="button"
          className="pick"
          aria-pressed={theirs === 'random'}
          onClick={() => setTheirs('random')}
        >
          <Shuffle size={28} />
          <div>
            <h3>{t('quick.random')}</h3>
            <div className="muted">{t('quick.randomHelp')}</div>
          </div>
        </button>
        {db.decks.map((d) => (
          <DeckPick key={d.id} deck={d} pressed={theirs === d.id} onClick={() => setTheirs(d.id)} />
        ))}
      </div>
      <h2>{t('quick.difficulty')}</h2>
      <div className="row">
        <div className="seg" role="group" aria-label={t('quick.difficulty')}>
          {DIFFICULTIES.map((d) => (
            <button key={d} type="button" aria-pressed={difficulty === d} onClick={() => setDifficulty(d)}>
              {t(`difficulty.${d}`)}
            </button>
          ))}
        </div>
        <span className="muted">{t(`difficulty.${difficulty}Help`)}</span>
      </div>
      <div style={{ marginTop: 24 }}>
        <button type="button" className="btn primary" style={{ fontSize: '1.15rem' }} onClick={play}>
          {t('quick.play')}
        </button>
      </div>
    </div>
  );
}
