import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Element } from '../../content/schema';
import { ElementIcon } from './ElementIcon';

/** Images that failed to load once are remembered, so placeholders don't flicker. */
const missing = new Set<string>();
const base = import.meta.env.BASE_URL;

export function artUrl(image: string) {
  return `${base}${image}`;
}

/**
 * Shows public/<image>. When the file doesn't exist yet, renders a styled text
 * placeholder (element colors, icon and the name) instead.
 */
export function CardArt({
  image,
  name,
  element,
  size = 'card',
}: {
  image: string;
  name: string;
  element: Element;
  size?: 'card' | 'unit' | 'hero';
}) {
  const { t } = useTranslation();
  const src = artUrl(image);
  const [failed, setFailed] = useState(missing.has(src));
  return (
    <div className="art" data-el={element}>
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
        <div className="art-fallback" title={t('art.missing', { file: `public/${image}` })}>
          <ElementIcon
            element={element}
            className="glyph"
            size={size === 'card' ? '2.6em' : size === 'hero' ? '2.4em' : '2.2em'}
          />
          {size !== 'unit' && <div className="fb-name">{size === 'hero' ? name.split(' ')[0] : name}</div>}
          {size === 'card' && <div className="fb-note">{t('art.placeholder')}</div>}
        </div>
      )}
    </div>
  );
}
