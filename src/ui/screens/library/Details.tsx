import { useTranslation } from 'react-i18next';
import { cardBalance } from '../../../balance/score';
import type { CardDef, HeroDef } from '../../../content/schema';
import { effectsText } from '../../../content/text';
import { CardArt } from '../../components/card/CardArt';
import { CardView } from '../../components/card/CardView';
import { MiniPortrait } from '../../components/MiniPortrait';
import { Muted } from '../../kit';
import { db } from '../../store';
import styles from './Library.module.css';

/** A large card with its paper balance score. */
export function CardDetail({ def }: { def: CardDef }) {
  const { t } = useTranslation();
  const balance = def.token ? null : cardBalance(db, def);
  return (
    <>
      <CardView def={def} size="xl" flavor />
      {balance && (
        <Muted className={styles.balance}>
          {t('library.balance', { score: balance.score, budget: balance.budget })}
          {balance.note && <span style={{ display: 'block' }}>{balance.note}</span>}
        </Muted>
      )}
    </>
  );
}

/** Hero portrait, title, power and flavor. */
export function HeroDetail({ hero }: { hero: HeroDef }) {
  return (
    <div className={styles.hero}>
      <div style={{ display: 'grid', justifyItems: 'center' }}>
        <MiniPortrait hero={hero} size={160} large />
      </div>
      <h2 style={{ marginBottom: 0 }}>{hero.name}</h2>
      <Muted style={{ margin: 0 }}>{hero.title}</Muted>
      <div className={styles.power}>
        <CardArt
          className={styles.powerArt}
          image={hero.power.art.image}
          name={hero.power.name}
          element={hero.element}
          size="hero"
          compact
        />
        <p>
          <b>{hero.power.name}</b> ({db.rules.heroPowerCost}): {effectsText(db, hero.power.effects)}
        </p>
      </div>
      <Muted>
        <i>{hero.flavor}</i>
      </Muted>
    </div>
  );
}
