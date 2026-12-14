import { ArrowRight, Hexagon, Plus, Swords } from 'lucide-react';
import { effectsText } from '../../../content/text';
import { CardView } from '../../components/card/CardView';
import { MiniPortrait } from '../../components/MiniPortrait';
import { db, type HistoryEntry } from '../../store';
import styles from './EntryPopover.module.css';

function Card({ id, size = 'md' }: { id?: string; size?: 'sm' | 'md' }) {
  const def = id ? db.cards.get(id) : undefined;
  return def ? <CardView def={def} size={size} /> : null;
}

function Hero({ id }: { id?: string }) {
  const hero = id ? db.heroes.get(id) : undefined;
  return hero ? <MiniPortrait hero={hero} size={84} large /> : null;
}

/** The cards involved, laid out to read as the move: A + B, attacker → target, spell → unit. */
export function EntryCards({ entry: e }: { entry: HistoryEntry }) {
  const [a, b] = e.cards;
  const target = e.target?.cardId ? <Card id={e.target.cardId} size="sm" /> : <Hero id={e.target?.heroId} />;
  switch (e.kind) {
    case 'fusion':
      return (
        <div className={styles.cards}>
          <Card id={a} size="sm" />
          <Plus className={styles.join} size={22} />
          <Card id={b} size="sm" />
        </div>
      );
    case 'attack':
    case 'infuse':
      return (
        <div className={styles.cards}>
          <Card id={a} size="sm" />
          {e.kind === 'attack' ? (
            <Swords className={styles.join} size={22} />
          ) : (
            <ArrowRight className={styles.join} size={22} />
          )}
          {target}
        </div>
      );
    case 'power': {
      const hero = db.heroes.get(e.heroId ?? '');
      return (
        <div className={styles.power}>
          <Hero id={e.heroId} />
          <p>{hero ? effectsText(db, hero.power.effects) : ''}</p>
        </div>
      );
    }
    case 'turn':
    case 'dusk':
      return null;
    default:
      return a ? (
        <div className={styles.cards}>
          <Card id={a} />
        </div>
      ) : (
        <div className={styles.cards}>
          <div className={styles.cardBack}>
            <Hexagon size={40} />
          </div>
        </div>
      );
  }
}
