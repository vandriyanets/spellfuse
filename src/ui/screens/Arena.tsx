import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DIFFICULTIES, type Difficulty } from '../../ai/ai';
import { bucketOf } from '../../ai/deckbuilder';
import { ARENA_MAX_LOSSES, ARENA_MAX_WINS } from '../../modes/arena';
import { CardArt } from '../components/CardArt';
import { CardView } from '../components/CardView';
import { db, useStore } from '../store';

function Record({ wins, losses }: { wins: number; losses: number }) {
  const { t } = useTranslation();
  return (
    <div className="record" role="img" aria-label={t('arena.record', { w: wins, l: losses })}>
      {Array.from({ length: ARENA_MAX_WINS }, (_, i) => (
        <span key={`w${i}`} className={`w ${i < wins ? 'on' : ''}`} />
      ))}
      <span style={{ width: 12 }} />
      {Array.from({ length: ARENA_MAX_LOSSES }, (_, i) => (
        <span key={`l${i}`} className={`l ${i < losses ? 'on' : ''}`} />
      ))}
    </div>
  );
}

export function DeckSummary({ cards }: { cards: string[] }) {
  const { t } = useTranslation();
  const buckets = new Array(7).fill(0);
  const counts = new Map<string, number>();
  for (const id of cards) {
    counts.set(id, (counts.get(id) ?? 0) + 1);
    buckets[bucketOf(db.cards.get(id)!.cost)]++;
  }
  const max = Math.max(1, ...buckets);
  const list = [...counts]
    .map(([id, n]) => ({ def: db.cards.get(id)!, n }))
    .sort((a, b) => a.def.cost - b.def.cost || a.def.name.localeCompare(b.def.name));
  return (
    <div className="grid">
      <div className="curve" role="img" aria-label={t('arena.curve')}>
        {buckets.map((n, i) => (
          <div key={i} style={{ height: `${(70 * n) / max}px` }}>
            <b>{n || ''}</b>
            <span>{i === 0 ? '0-1' : i === 6 ? '7+' : i + 1}</span>
          </div>
        ))}
      </div>
      <div className="decklist" style={{ marginTop: 18 }}>
        {list.map(({ def, n }) => (
          <div key={def.id} className="dl" data-el={def.element}>
            <span className="c">{def.cost}</span>
            <span style={{ flex: 1 }}>{def.name}</span>
            {n > 1 && <b>×{n}</b>}
          </div>
        ))}
      </div>
    </div>
  );
}

export function ArenaScreen() {
  const { t } = useTranslation();
  const run = useStore((s) => s.arena);
  const best = useStore((s) => s.arenaBest);
  const { go, arenaStart, arenaChooseHero, arenaPick, arenaPlay, arenaAbandon } = useStore.getState();
  const [difficulty, setDifficulty] = useState<Difficulty>('normal');
  const [hover, setHover] = useState<string | null>(null);

  const header = (
    <div className="page-head">
      <button
        type="button"
        className="btn small ghost"
        onClick={() => go('menu')}
        aria-label={t('common.back')}
      >
        <ArrowLeft size={18} />
      </button>
      <h1>{t('arena.title')}</h1>
      {run && <Record wins={run.wins} losses={run.losses} />}
    </div>
  );

  if (!run || run.status === 'done') {
    return (
      <div className="page">
        {header}
        {run?.status === 'done' && (
          <div className="panel" style={{ padding: 18, marginBottom: 18 }}>
            <h2 style={{ marginTop: 0 }}>{t('arena.finished', { w: run.wins, l: run.losses })}</h2>
            <ul>
              {run.history.map((h, i) => (
                <li key={i}>
                  {h.won ? '✔' : '✘'} {h.opponent}
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="panel" style={{ padding: 18 }}>
          <p>{t('arena.intro', { w: ARENA_MAX_WINS, l: ARENA_MAX_LOSSES })}</p>
          <p className="muted">{t('arena.best', { n: best })}</p>
          <div className="row" style={{ marginTop: 12 }}>
            <div className="seg" role="group" aria-label={t('quick.difficulty')}>
              {DIFFICULTIES.map((d) => (
                <button
                  key={d}
                  type="button"
                  aria-pressed={difficulty === d}
                  onClick={() => setDifficulty(d)}
                >
                  {t(`difficulty.${d}`)}
                </button>
              ))}
            </div>
            <button type="button" className="btn primary" onClick={() => arenaStart(difficulty)}>
              {t('arena.start')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (run.status === 'hero') {
    return (
      <div className="page">
        {header}
        <h2>{t('arena.chooseHero')}</h2>
        <div className="pick-grid">
          {run.heroOptions.map((h, i) => {
            const hero = db.heroes.get(h.heroId)!;
            return (
              <button
                key={i}
                type="button"
                className="pick"
                data-el={hero.element}
                onClick={() => arenaChooseHero(i)}
              >
                <div className="mini-portrait" data-el={hero.element}>
                  <CardArt image={hero.art.image} name={hero.name} element={hero.element} size="unit" />
                </div>
                <div>
                  <h3>{hero.name}</h3>
                  <div className="muted">{hero.title}</div>
                  <div>
                    {t(`rules:element.${hero.element}`)} + {t(`rules:element.${h.secondary}`)} ·{' '}
                    {hero.power.name}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  const hero = db.heroes.get(run.hero!.heroId)!;
  if (run.status === 'draft') {
    return (
      <div className="page">
        {header}
        <div className="lib-layout">
          <div>
            <h2>{t('arena.pick', { n: run.picks.length + 1, of: db.rules.deckSize })}</h2>
            <p className="muted">
              {hero.name} · {t(`rules:element.${hero.element}`)} + {t(`rules:element.${run.hero!.secondary}`)}
            </p>
            <div className="draft-row">
              {run.offer.map((id) => (
                <CardView
                  key={id}
                  def={db.cards.get(id)!}
                  size="lg"
                  flavor
                  onClick={() => arenaPick(id)}
                  onMouseEnter={() => setHover(id)}
                  onMouseLeave={() => setHover(null)}
                />
              ))}
            </div>
          </div>
          <div className="panel lib-detail" style={{ justifyItems: 'stretch' }}>
            <h3 style={{ margin: 0 }}>{t('arena.deckSoFar', { n: run.picks.length })}</h3>
            <DeckSummary cards={hover ? [...run.picks, hover] : run.picks} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      {header}
      <div className="lib-layout">
        <div className="panel" style={{ padding: 18 }}>
          <h2 style={{ marginTop: 0 }}>
            {hero.name} · {t(`rules:element.${hero.element}`)} + {t(`rules:element.${run.hero!.secondary}`)}
          </h2>
          <p>{t('arena.ready', { w: run.wins, l: run.losses })}</p>
          <div className="row">
            <button type="button" className="btn primary" onClick={arenaPlay}>
              {t('arena.play')}
            </button>
            <button
              type="button"
              className="btn ghost"
              onClick={() => {
                if (window.confirm(t('arena.abandonConfirm'))) arenaAbandon();
              }}
            >
              {t('arena.abandon')}
            </button>
          </div>
          {run.history.length > 0 && (
            <ul>
              {run.history.map((h, i) => (
                <li key={i}>
                  {h.won ? '✔' : '✘'} {h.opponent}
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="panel lib-detail" style={{ justifyItems: 'stretch' }}>
          <h3 style={{ margin: 0 }}>{t('arena.yourDeck')}</h3>
          <DeckSummary cards={run.picks} />
        </div>
      </div>
    </div>
  );
}
