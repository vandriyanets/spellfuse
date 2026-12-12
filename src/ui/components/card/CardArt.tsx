import clsx from 'clsx';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Element } from '../../../content/schema';
import styles from './CardArt.module.css';
import { ElementIcon } from './ElementIcon';

/** Images that failed to load once are remembered, so placeholders don't flicker. */
const missing = new Set<string>();
const base = import.meta.env.BASE_URL;

export function artUrl(image: string) {
  return `${base}${image}`;
}

const ICON_SIZE = { card: '2.6em', hero: '2.4em', unit: '2.2em' };

/**
 * Shows public/<image>. Until that file exists, renders a styled text placeholder
 * (element colors, icon and name) instead.
 */
export function CardArt({
  image,
  name,
  element,
  size = 'card',
  compact,
  className,
}: {
  image: string;
  name: string;
  element: Element;
  size?: 'card' | 'unit' | 'hero';
  /** Hide the name and note (small cards show the name elsewhere). */
  compact?: boolean;
  className?: string;
}) {
  const { t } = useTranslation();
  const src = artUrl(image);
  const [failed, setFailed] = useState(missing.has(src));
  return (
    <div className={clsx(styles.art, className)} data-el={element} data-size={size}>
      {!failed && (
        <img
          src={src}
          alt=""
          draggable={false}
          onError={() => {
            missing.add(src);
            setFailed(true);
          }}
        />
      )}
      {failed && (
        <div className={styles.fallback} title={t('art.missing', { file: `public/${image}` })}>
          <ElementIcon element={element} className={styles.glyph} size={ICON_SIZE[size]} />
          {size !== 'unit' && !compact && (
            <div className={styles.name}>{size === 'hero' ? name.split(' ')[0] : name}</div>
          )}
          {size === 'card' && !compact && <div className={styles.note}>{t('art.placeholder')}</div>}
        </div>
      )}
    </div>
  );
}
