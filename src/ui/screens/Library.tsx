import { ArrowLeft, Check, Copy, ImageOff } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cardBalance } from '../../balance/score';
import { type ArtEntry, allArtEntries } from '../../content/prompts';
import { CARD_TYPES, type CardDef, ELEMENTS, RARITIES } from '../../content/schema';
import { effectsText } from '../../content/text';
import { artUrl, CardArt } from '../components/CardArt';
import { CardView } from '../components/CardView';
import { db, useStore } from '../store';

const status = new Map<string, boolean>();
/** Probes which image files exist (once per session). */
function useArtStatus(entries: ArtEntry[]) {
  const [, force] = useState(0);
  useEffect(() => {
    let alive = true;
    for (const e of entries) {
      if (status.has(e.image)) continue;
      const img = new Image();
      img.onload = () => {
        status.set(e.image, true);
        if (alive) force((n) => n + 1);
      };
      img.onerror = () => {
        status.set(e.image, false);
        if (alive) force((n) => n + 1);
      };
      img.src = artUrl(e.image);
    }
    return () => {
      alive = false;
    };
  }, [entries]);
  return (image: string) => status.get(image);
}

export function Library() {
  const { t } = useTranslation();
  const go = useStore((s) => s.go);
  const entries = useMemo(() => allArtEntries(db), []);
  const hasArt = useArtStatus(entries);
  const [tab, setTab] = useState<'cards' | 'tokens' | 'heroes'>('cards');
  const [el, setEl] = useState('all');
  const [type, setType] = useState('all');
  const [rarity, setRarity] = useState('all');
  const [query, setQuery] = useState('');
  const [missingOnly, setMissingOnly] = useState(false);
  const [sel, setSel] = useState<string>(db.pool[0]!.id);
  const [copied, setCopied] = useState(false);

  const source: CardDef[] = tab === 'tokens' ? [...db.cards.values()].filter((c) => c.token) : db.pool;
  const list = source.filter(
    (c) =>
      (el === 'all' || c.element === el) &&
      (type === 'all' || c.type === type) &&
      (rarity === 'all' || c.rarity === rarity) &&
      (!query || c.name.toLowerCase().includes(query.toLowerCase())) &&
      (!missingOnly || hasArt(c.art.image) === false),
  );
  const present = entries.filter((e) => hasArt(e.image)).length;
  const entry = entries.find((e) => e.id === sel);
  const def = db.cards.get(sel);
  const hero = db.heroes.get(sel);
  const copy = async () => {
    if (!entry) return;
    try {
      await navigator.clipboard.writeText(entry.prompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked */
    }
  };

  return (
    <div className="page" style={{ maxWidth: 1300 }}>
      <div className="page-head">
        <button
          type="button"
          className="btn small ghost"
          onClick={() => go('menu')}
          aria-label={t('common.back')}
        >
          <ArrowLeft size={18} />
        </button>
        <h1>{t('library.title')}</h1>
        <span className="chip">{t('library.artStatus', { n: present, total: entries.length })}</span>
      </div>
      <div className="filters">
        <div className="seg" role="group">
          {(['cards', 'tokens', 'heroes'] as const).map((x) => (
            <button key={x} type="button" aria-pressed={tab === x} onClick={() => setTab(x)}>
              {t(`library.${x}`)}
            </button>
          ))}
        </div>
        {tab !== 'heroes' && (
          <>
            <input
              placeholder={t('library.search')}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label={t('library.search')}
            />
            <select value={el} onChange={(e) => setEl(e.target.value)} aria-label={t('library.element')}>
              <option value="all">{t('library.allElements')}</option>
              {ELEMENTS.map((x) => (
                <option key={x} value={x}>
                  {t(`rules:element.${x}`)}
                </option>
              ))}
            </select>
            <select value={type} onChange={(e) => setType(e.target.value)} aria-label={t('library.type')}>
              <option value="all">{t('library.allTypes')}</option>
              {CARD_TYPES.map((x) => (
                <option key={x} value={x}>
                  {t(`rules:type.${x}`)}
                </option>
              ))}
            </select>
            <select
              value={rarity}
              onChange={(e) => setRarity(e.target.value)}
              aria-label={t('library.rarity')}
            >
              <option value="all">{t('library.allRarities')}</option>
              {RARITIES.map((x) => (
                <option key={x} value={x}>
                  {t(`rules:rarity.${x}`)}
                </option>
              ))}
            </select>
            <label className="chip">
              <input
                type="checkbox"
                checked={missingOnly}
                onChange={(e) => setMissingOnly(e.target.checked)}
              />{' '}
              <ImageOff size={14} /> {t('library.missingOnly')}
            </label>
            <span className="muted">{t('library.count', { count: list.length })}</span>
          </>
        )}
      </div>
      <div className="lib-layout">
        <div className="lib-grid">
          {tab === 'heroes'
            ? db.heroList.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  className="pick"
                  data-el={h.element}
                  aria-pressed={sel === h.id}
                  onClick={() => setSel(h.id)}
                >
                  <div className="mini-portrait" data-el={h.element}>
                    <CardArt image={h.art.image} name={h.name} element={h.element} size="unit" />
                  </div>
                  <div>
                    <h3>{h.name}</h3>
                    <div className="muted">{h.power.name}</div>
                  </div>
                </button>
              ))
            : list.map((c) => (
                <div key={c.id} style={{ position: 'relative' }}>
                  <CardView
                    def={c}
                    size="sm"
                    onClick={() => setSel(c.id)}
                    className={sel === c.id ? 'selected' : undefined}
                  />
                  {hasArt(c.art.image) === false && (
                    <span className="art-badge" title={t('library.noArt')}>
                      <ImageOff size={10} />
                    </span>
                  )}
                </div>
              ))}
        </div>
        <aside className="panel lib-detail">
          {def && <CardView def={def} size="xl" flavor />}
          {hero && (
            <div style={{ textAlign: 'center' }}>
              <div
                className="mini-portrait"
                data-el={hero.element}
                style={{
                  width: 160,
                  height: 160,
                  borderRadius: '50%',
                  overflow: 'hidden',
                  margin: '0 auto',
                  border: '4px solid var(--el)',
                }}
              >
                <CardArt image={hero.art.image} name={hero.name} element={hero.element} size="hero" />
              </div>
              <h2 style={{ marginBottom: 0 }}>{hero.name}</h2>
              <div className="muted">{hero.title}</div>
              <p>
                <b>{hero.power.name}</b> ({db.rules.heroPowerCost}): {effectsText(db, hero.power.effects)}
              </p>
              <p className="muted">
                <i>{hero.flavor}</i>
              </p>
            </div>
          )}
          {def && !def.token && <BalanceLine def={def} />}
          {entry && (
            <>
              <div style={{ width: '100%' }}>
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <b>{t('library.image')}</b>
                  <span className="chip">
                    {hasArt(entry.image) ? t('library.present') : t('library.missing')}
                  </span>
                </div>
                <code style={{ fontSize: '0.8rem', wordBreak: 'break-all' }}>public/{entry.image}</code>
              </div>
              <div style={{ width: '100%' }}>
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <b>{t('library.prompt')}</b>
                  <button type="button" className="btn small" onClick={copy}>
                    {copied ? <Check size={14} /> : <Copy size={14} />}{' '}
                    {copied ? t('library.copied') : t('library.copy')}
                  </button>
                </div>
                <pre>{entry.prompt}</pre>
              </div>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}

function BalanceLine({ def }: { def: CardDef }) {
  const { t } = useTranslation();
  const b = cardBalance(db, def);
  return (
    <div className="muted" style={{ fontSize: '0.85rem', textAlign: 'center' }}>
      {t('library.balance', { score: b.score, budget: b.budget })}
      {b.note && <div>{b.note}</div>}
    </div>
  );
}
