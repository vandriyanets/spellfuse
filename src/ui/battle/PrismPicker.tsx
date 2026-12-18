import { useTranslation } from 'react-i18next';
import { reactionText } from '../../content/text';
import { PickButton, PickGrid } from '../components/PickButton';
import { Button, Overlay } from '../kit';
import { db, useStore } from '../store';
import { useBattle } from './BattleContext';

/** Arcane + Arcane: choose any Reaction. */
export function PrismPicker() {
  const { t } = useTranslation();
  const { step } = useBattle();
  if (step?.kind !== 'prism') {
    return null;
  }
  const { fillDraft, cancelDraft } = useStore.getState();
  return (
    <Overlay>
      <h2>{t('step.prism')}</h2>
      <PickGrid>
        {Object.entries(db.elements.reactions).map(([key, reaction]) => (
          <PickButton
            key={key}
            title={reaction.name}
            sub={reactionText(db, reaction)}
            onClick={() => fillDraft('prism', key)}
          />
        ))}
      </PickGrid>
      <Button style={{ marginTop: 14 }} onClick={cancelDraft}>
        {t('step.cancel')}
      </Button>
    </Overlay>
  );
}
