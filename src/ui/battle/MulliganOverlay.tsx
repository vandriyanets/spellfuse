import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cardOf } from '../../content/db';
import { CardView } from '../components/card/CardView';
import { Button, Chip, Muted, Overlay } from '../kit';
import { db, HUMAN, useStore } from '../store';
import { useBattle } from './BattleContext';
import styles from './MulliganOverlay.module.css';

/** Choose which opening cards to replace. */
export function MulliganOverlay() {
  const { t } = useTranslation();
  const { game, me } = useBattle();
  const [replace, setReplace] = useState<number[]>([]);
  if (game.phase !== 'mulligan' || me.mulliganed) {
    return null;
  }
  const toggle = (uid: number) =>
    setReplace(replace.includes(uid) ? replace.filter((x) => x !== uid) : [...replace, uid]);
  return (
    <Overlay>
      <h2 className={styles.title}>
        {game.firstPlayer === HUMAN ? t('mulligan.first') : t('mulligan.second')}
      </h2>
      <Muted>{t('mulligan.help')}</Muted>
      <div className={styles.cards} data-stagger>
        {me.hand.map((card) => {
          const out = replace.includes(card.uid);
          return (
            <div key={card.uid} className={styles.cardWrap}>
              <CardView def={cardOf(db, card.cardId)} size="md" dim={out} onClick={() => toggle(card.uid)} />
              {out && (
                <Chip tone="bad" className={styles.replace}>
                  {t('mulligan.replace')}
                </Chip>
              )}
            </div>
          );
        })}
      </div>
      <Button variant="primary" onClick={() => useStore.getState().mulligan(replace)}>
        {replace.length ? t('mulligan.confirmN', { count: replace.length }) : t('mulligan.keep')}
      </Button>
    </Overlay>
  );
}
