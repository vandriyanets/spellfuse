import { ImageOff } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { allArtEntries } from '../../../content/prompts';
import type { CardDef } from '../../../content/schema';
import { CardView } from '../../components/card/CardView';
import { MiniPortrait } from '../../components/MiniPortrait';
import { PickButton } from '../../components/PickButton';
import { Chip, Page, Panel, Segmented } from '../../kit';
import { db, useStore } from '../../store';
import { ArtInfo } from './ArtInfo';
import { CardDetail, HeroDetail } from './Details';
import styles from './Library.module.css';
import { type Filters, LibraryFilters, NO_FILTERS } from './LibraryFilters';
import { useArtStatus } from './useArtStatus';

type Tab = 'cards' | 'tokens' | 'heroes';

/** Browse every card, hero and token, see which images are missing and copy their prompts. */
export function LibraryScreen() {
  const { t } = useTranslation();
  const go = useStore((s) => s.go);
  const entries = useMemo(() => allArtEntries(db), []);
  const hasArt = useArtStatus(entries);
  const [tab, setTab] = useState<Tab>('cards');
  const [f, setFilters] = useState<Filters>(NO_FILTERS);
  const [sel, setSel] = useState<string>(db.pool[0]!.id);

  const source: CardDef[] = tab === 'tokens' ? [...db.cards.values()].filter((c) => c.token) : db.pool;
  const list = source.filter(
    (c) =>
      (f.element === 'all' || c.element === f.element) &&
      (f.type === 'all' || c.type === f.type) &&
      (f.rarity === 'all' || c.rarity === f.rarity) &&
      (!f.query || c.name.toLowerCase().includes(f.query.toLowerCase())) &&
      (!f.missingOnly || hasArt(c.art.image) === false),
  );
  const present = entries.filter((e) => hasArt(e.image)).length;
  const entry = entries.find((e) => e.id === sel);
  const def = db.cards.get(sel);
  const hero = db.heroes.get(sel);

  return (
    <Page
      title={t('library.title')}
      onBack={() => go('menu')}
      maxWidth={1300}
      extra={<Chip>{t('library.artStatus', { n: present, total: entries.length })}</Chip>}
    >
      <div className={styles.filters}>
        <Segmented
          label={t('library.title')}
          value={tab}
          onChange={setTab}
          options={(['cards', 'tokens', 'heroes'] as const).map((x) => ({
            value: x,
            label: t(`library.${x}`),
          }))}
        />
        {tab !== 'heroes' && <LibraryFilters value={f} onChange={setFilters} count={list.length} />}
      </div>
      <div className={styles.layout}>
        <div className={styles.grid}>
          {tab === 'heroes'
            ? db.heroList.map((h) => (
                <PickButton
                  key={h.id}
                  title={h.name}
                  sub={h.power.name}
                  element={h.element}
                  pressed={sel === h.id}
                  icon={<MiniPortrait hero={h} />}
                  onClick={() => setSel(h.id)}
                />
              ))
            : list.map((c) => (
                <div key={c.id} className={styles.cell}>
                  <CardView def={c} size="sm" selected={sel === c.id} onClick={() => setSel(c.id)} />
                  {hasArt(c.art.image) === false && (
                    <span className={styles.noArt} title={t('library.noArt')}>
                      <ImageOff size={10} />
                    </span>
                  )}
                </div>
              ))}
        </div>
        <Panel className={styles.detail}>
          {def && <CardDetail def={def} />}
          {hero && <HeroDetail hero={hero} />}
          {entry && <ArtInfo entry={entry} present={hasArt(entry.image)} />}
        </Panel>
      </div>
    </Page>
  );
}
