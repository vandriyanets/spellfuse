import { Flag, Home } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CardView } from '../components/card/CardView';
import { Button, Muted } from '../kit';
import { db, useStore } from '../store';
import { useBattle } from './BattleContext';
import { BattleLog } from './BattleLog';
import styles from './Sidebar.module.css';

/** Card preview (hovered or selected card), the battle log, and Concede / Leave. */
export function Sidebar() {
  const { t } = useTranslation();
  const { battle, me, hover, selected } = useBattle();
  const { concede, leaveBattle } = useStore.getState();
  const previewId = hover ?? (selected ? me.hand.find((c) => c.uid === selected)?.cardId : null);
  const preview = previewId ? db.cards.get(previewId) : null;
  return (
    <aside className={styles.sidebar}>
      <div className={styles.preview}>
        {preview ? (
          <CardView def={preview} size="md" flavor />
        ) : (
          <Muted className={styles.hint}>{t('battle.previewHint')}</Muted>
        )}
      </div>
      <BattleLog />
      <div className={styles.tools}>
        <Button size="sm" onClick={concede} disabled={!!battle.result}>
          <Flag size={14} /> {t('battle.concede')}
        </Button>
        <Button size="sm" variant="ghost" onClick={leaveBattle}>
          <Home size={14} /> {t('battle.leave')}
        </Button>
      </div>
    </aside>
  );
}
