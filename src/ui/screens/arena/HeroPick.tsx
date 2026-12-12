import { useTranslation } from 'react-i18next';
import type { ArenaRun } from '../../../modes/arena';
import { MiniPortrait } from '../../components/MiniPortrait';
import { PickButton, PickGrid } from '../../components/PickButton';
import { db, useStore } from '../../store';

/** Choose one of three offered mages. */
export function HeroPick({ run }: { run: ArenaRun }) {
  const { t } = useTranslation();
  return (
    <>
      <h2>{t('arena.chooseHero')}</h2>
      <PickGrid>
        {run.heroOptions.map((h, i) => {
          const hero = db.heroes.get(h.heroId)!;
          return (
            <PickButton
              key={hero.id}
              title={hero.name}
              sub={hero.title}
              element={hero.element}
              icon={<MiniPortrait hero={hero} />}
              onClick={() => useStore.getState().arenaChooseHero(i)}
            >
              {t(`rules:element.${hero.element}`)} + {t(`rules:element.${h.secondary}`)} · {hero.power.name}
            </PickButton>
          );
        })}
      </PickGrid>
    </>
  );
}
