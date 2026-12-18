import { Flag, Home } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { handCardOf } from '../../engine';
import { CardView } from '../components/card/CardView';
import { Button, Muted } from '../kit';
import { db, useStore } from '../store';
import { useBattle } from './BattleContext';
import { BoardSizeControl } from './BoardSizeControl';
import styles from './Sidebar.module.css';
import { Timeline } from './timeline/Timeline';

/** Card preview (hovered or selected card), the battle history timeline, and Concede / Leave. */
export function Sidebar() {
  const { t } = useTranslation();
  const { battle, me, hover, selected } = useBattle();
  const { concede, leaveBattle } = useStore.getState();
  const previewId = hover ?? handCardOf(me, selected)?.cardId ?? null;
  const preview = previewId ? db.cards.get(previewId) : null;
  return (
    <aside className={styles.sidebar}>
      {/* A fixed, card-sized slot: hovering cards never moves the history below it. */}
      <div className={styles.preview}>
        {preview ? (
          <div key={preview.id} className={styles.card}>
            <CardView def={preview} size="md" flavor />
          </div>
        ) : (
          <div className={styles.empty}>
            <Muted className={styles.hint}>{t('battle.previewHint')}</Muted>
          </div>
        )}
      </div>
      <Timeline />
      <div className={styles.tools}>
        <Button size="sm" onClick={concede} disabled={!!battle.result}>
          <Flag size={14} /> {t('battle.concede')}
        </Button>
        <Button size="sm" variant="ghost" onClick={leaveBattle}>
          <Home size={14} /> {t('battle.leave')}
        </Button>
        <BoardSizeControl />
      </div>
    </aside>
  );
}
