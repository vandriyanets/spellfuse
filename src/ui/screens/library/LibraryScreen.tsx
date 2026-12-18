import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { allArtEntries } from '../../../content/prompts';
import type { CardDef } from '../../../content/schema';
import { Chip, Page, Panel, Segmented } from '../../kit';
import { db, useStore } from '../../store';
import { ArtInfo } from './ArtInfo';
import { CardDetail, HeroDetail } from './Details';
import styles from './Library.module.css';
import { type Filters, LibraryFilters, NO_FILTERS } from './LibraryFilters';
import { LibraryGrid } from './LibraryGrid';
import { useArtStatus } from './useArtStatus';

const TABS = ['cards', 'tokens', 'heroes'] as const;
type Tab = (typeof TABS)[number];

const tokens = (): CardDef[] => [...db.cards.values()].filter((card) => card.token);

/** What to show first on a tab, instead of the last pick from another tab. */
function firstIdOf(tab: Tab): string | undefined {
  switch (tab) {
    case 'heroes':
      return db.heroList[0]?.id;
    case 'tokens':
      return tokens()[0]?.id;
    case 'cards':
      return db.pool[0]?.id;
  }
}

/** Whether a card passes the filters (`hasArt` is undefined while the image check runs). */
function matches(card: CardDef, filters: Filters, hasArt: (image: string) => boolean | undefined): boolean {
  const query = filters.query.toLowerCase();
  return (
    (filters.element === 'all' || card.element === filters.element) &&
    (filters.type === 'all' || card.type === filters.type) &&
    (filters.rarity === 'all' || card.rarity === filters.rarity) &&
    (!query || card.name.toLowerCase().includes(query)) &&
    (!filters.missingOnly || hasArt(card.art.image) === false)
  );
}

/** Browse every card, hero and token, see which images are missing and copy their prompts. */
export function LibraryScreen() {
  const { t } = useTranslation();
  const goTo = useStore((state) => state.goTo);
  const entries = useMemo(() => allArtEntries(db), []);
  const hasArt = useArtStatus(entries);
  const [tab, setTab] = useState<Tab>('cards');
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [selected, setSelected] = useState<string>(firstIdOf('cards') ?? '');

  const source = tab === 'tokens' ? tokens() : db.pool;
  const list = source.filter((card) => matches(card, filters, hasArt));
  const present = entries.filter((artEntry) => hasArt(artEntry.image)).length;
  const entry = entries.find((artEntry) => artEntry.id === selected);
  const def = db.cards.get(selected);
  const hero = db.heroes.get(selected);
  const switchTab = (next: Tab) => {
    setTab(next);
    const first = firstIdOf(next);
    if (first) {
      setSelected(first);
    }
  };

  return (
    <Page
      title={t('library.title')}
      onBack={() => goTo('menu')}
      maxWidth={1300}
      extra={<Chip>{t('library.artStatus', { value: present, total: entries.length })}</Chip>}
    >
      <div className={styles.filters}>
        <Segmented
          label={t('library.title')}
          value={tab}
          onChange={switchTab}
          options={TABS.map((option) => ({ value: option, label: t(`library.${option}`) }))}
        />
        {tab !== 'heroes' && <LibraryFilters value={filters} onChange={setFilters} count={list.length} />}
      </div>
      <div className={styles.layout}>
        {/* Keyed by tab: switching tabs deals the grid in again. */}
        <LibraryGrid
          key={tab}
          heroes={tab === 'heroes'}
          cards={list}
          selected={selected}
          onSelect={setSelected}
          hasArt={hasArt}
        />
        <Panel className={styles.detail}>
          <div key={selected} className={styles.detailBody}>
            {def && <CardDetail def={def} />}
            {hero && <HeroDetail hero={hero} />}
            {entry && <ArtInfo entry={entry} present={hasArt(entry.image)} />}
          </div>
        </Panel>
      </div>
    </Page>
  );
}
