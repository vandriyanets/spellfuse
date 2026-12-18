import { useTranslation } from 'react-i18next';
import { heroOf } from '../../../content/db';
import type { DeckDef } from '../../../content/schema';
import { MiniPortrait } from '../../components/MiniPortrait';
import { PickButton } from '../../components/PickButton';
import { db } from '../../store';

/** A starter deck tile: hero portrait, elements and description. */
export function DeckPick({
  deck,
  pressed,
  onClick,
}: {
  deck: DeckDef;
  pressed: boolean;
  onClick: () => void;
}) {
  const { t } = useTranslation();
  const hero = heroOf(db, deck.hero);
  return (
    <PickButton
      title={deck.name}
      element={hero.element}
      pressed={pressed}
      onClick={onClick}
      icon={<MiniPortrait hero={hero} />}
      sub={`${hero.name} · ${t(`rules:element.${hero.element}`)} + ${t(`rules:element.${deck.secondary}`)}`}
    >
      <div style={{ fontSize: '0.85rem', marginTop: 4 }}>{deck.description}</div>
    </PickButton>
  );
}
