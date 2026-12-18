import { ImageOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CARD_TYPES, ELEMENTS, RARITIES } from '../../../content/schema';
import { Chip } from '../../kit';
import styles from './Library.module.css';

export interface Filters {
  element: string;
  type: string;
  rarity: string;
  query: string;
  missingOnly: boolean;
}

export const NO_FILTERS: Filters = {
  element: 'all',
  type: 'all',
  rarity: 'all',
  query: '',
  missingOnly: false,
};

/** Search box, element / type / rarity selects and the "missing art only" toggle. */
export function LibraryFilters({
  value,
  onChange,
  count,
}: {
  value: Filters;
  onChange: (filters: Filters) => void;
  count: number;
}) {
  const { t } = useTranslation();
  const update = (patch: Partial<Filters>) => onChange({ ...value, ...patch });
  const select = (
    key: 'element' | 'type' | 'rarity',
    all: string,
    options: readonly string[],
    labelGroup: string,
  ) => (
    <select
      value={value[key]}
      onChange={(event) => update({ [key]: event.target.value })}
      aria-label={t(`library.${key}`)}
    >
      <option value="all">{t(all)}</option>
      {options.map((option) => (
        <option key={option} value={option}>
          {t(`rules:${labelGroup}.${option}`)}
        </option>
      ))}
    </select>
  );
  return (
    <>
      <input
        placeholder={t('library.search')}
        value={value.query}
        onChange={(event) => update({ query: event.target.value })}
        aria-label={t('library.search')}
      />
      {select('element', 'library.allElements', ELEMENTS, 'element')}
      {select('type', 'library.allTypes', CARD_TYPES, 'type')}
      {select('rarity', 'library.allRarities', RARITIES, 'rarity')}
      <Chip>
        <input
          type="checkbox"
          checked={value.missingOnly}
          onChange={(event) => update({ missingOnly: event.target.checked })}
        />{' '}
        <ImageOff size={14} /> {t('library.missingOnly')}
      </Chip>
      <span className={styles.count}>{t('library.count', { count })}</span>
    </>
  );
}
