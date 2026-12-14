import { Flame, Swords } from 'lucide-react';
import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import type { HeroDef, SecondaryElement } from '../../../../content/schema';
import type { ArenaRun, Opponent } from '../../../../modes/arena';
import { CardArt } from '../../../components/card/CardArt';
import { ElementIcon } from '../../../components/card/ElementIcon';
import { db } from '../../../store';
import styles from './Versus.module.css';

/** One side of the matchup: portrait with its element gems, name and title. */
function Fighter({
  hero,
  secondary,
  side,
  label,
  tough,
}: {
  hero: HeroDef;
  secondary: SecondaryElement;
  side: 'me' | 'foe';
  label: string;
  tough?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <motion.div
      className={styles.fighter}
      data-side={side}
      data-el={hero.element}
      initial={{ opacity: 0, x: side === 'me' ? -70 : 70 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ type: 'spring', stiffness: 150, damping: 17, delay: side === 'me' ? 0.05 : 0.25 }}
    >
      <div className={styles.label}>{label}</div>
      <div className={styles.portrait}>
        <div className={styles.frame}>
          <CardArt
            className={styles.art}
            image={hero.art.image}
            name={hero.name}
            element={hero.element}
            size="hero"
          />
        </div>
        <div className={styles.gems}>
          {[hero.element, secondary].map((el) => (
            <span key={el} className={styles.gem} data-el={el} title={t(`rules:element.${el}`)}>
              <ElementIcon element={el} size="1em" />
            </span>
          ))}
        </div>
        {tough && (
          <span className={styles.tough}>
            <Flame size="1em" aria-hidden /> {t('arena.tougher')}
          </span>
        )}
      </div>
      <div className={styles.name}>{hero.name}</div>
      <div className={styles.title}>{hero.title}</div>
    </motion.div>
  );
}

/** Your mage facing the next challenger, with the match number between them. */
export function Versus({ run, opponent }: { run: ArenaRun; opponent: Opponent }) {
  const { t } = useTranslation();
  const me = db.heroes.get(run.hero!.heroId)!;
  const foe = db.heroes.get(opponent.heroId)!;
  return (
    <div className={styles.versus}>
      <Fighter hero={me} secondary={run.hero!.secondary} side="me" label={t('arena.you')} />
      <motion.div
        className={styles.mid}
        initial={{ opacity: 0, scale: 0.4, rotate: -20 }}
        animate={{ opacity: 1, scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 13, delay: 0.45 }}
      >
        <div className={styles.match}>{t('arena.matchN', { n: run.wins + run.losses + 1 })}</div>
        <div className={styles.vs}>
          <Swords aria-hidden />
        </div>
      </motion.div>
      <Fighter
        hero={foe}
        secondary={opponent.secondary}
        side="foe"
        label={t('arena.nextFoe')}
        tough={opponent.difficulty !== run.difficulty}
      />
    </div>
  );
}
