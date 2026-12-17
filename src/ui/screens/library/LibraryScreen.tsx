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
          onChange={(x) => {
            setTab(x);
            // Show something from the new tab right away instead of the last pick.
            const first =
              x === 'heroes'
                ? db.heroList[0]
                : x === 'tokens'
                  ? [...db.cards.values()].find((c) => c.token)
                  : db.pool[0];
            if (first) setSel(first.id);
          }}
          options={(['cards', 'tokens', 'heroes'] as const).map((x) => ({
            value: x,
            label: t(`library.${x}`),
          }))}
        />
        {tab !== 'heroes' && <LibraryFilters value={f} onChange={setFilters} count={list.length} />}
      </div>
      <div className={styles.layout}>
        {/* Keyed by tab: switching tabs deals the grid in again. */}
        <LibraryGrid
          key={tab}
          heroes={tab === 'heroes'}
          cards={list}
          selected={sel}
          onSelect={setSel}
          hasArt={hasArt}
        />
        <Panel className={styles.detail}>
          <div key={sel} className={styles.detailBody}>
            {def && <CardDetail def={def} />}
            {hero && <HeroDetail hero={hero} />}
            {entry && <ArtInfo entry={entry} present={hasArt(entry.image)} />}
          </div>
        </Panel>
      </div>
    </Page>
  );
}
