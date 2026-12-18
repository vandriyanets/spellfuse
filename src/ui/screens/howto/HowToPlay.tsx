import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Muted, Page, Panel } from '../../kit';
import { db, useStore } from '../../store';
import styles from './HowTo.module.css';
import { HeroTable, InfusionTable, KeywordTable, ReactionTable } from './Tables';

const Section = ({ children }: { children: ReactNode }) => (
  <Panel padded className={styles.section}>
    {children}
  </Panel>
);

/** The rules, generated from the same data the game uses. */
export function HowToPlay() {
  const { t } = useTranslation();
  const goTo = useStore((state) => state.goTo);
  const rules = db.rules;
  return (
    <Page title={t('howto.title')} onBack={() => goTo('menu')} maxWidth={900}>
      <Section>
        <h2>{t('howto.goalTitle')}</h2>
        <p>{t('howto.goal', { health: rules.startingHealth, deck: rules.deckSize })}</p>
        <h2>{t('howto.turnTitle')}</h2>
        <ol>
          <li>{t('howto.turn1', { max: rules.maxMana })}</li>
          <li>{t('howto.turn2')}</li>
          <li>{t('howto.turn3', { board: rules.boardSize, power: rules.heroPowerCost })}</li>
          <li>{t('howto.turn4')}</li>
        </ol>
        <Muted>{t('howto.second', { card: db.cards.get(rules.secondPlayerBonusCard)?.name })}</Muted>
      </Section>
      <Section>
        <h2>{t('howto.fusionTitle')}</h2>
        <p>{t('howto.fusion', { discount: rules.fusionDiscount })}</p>
        <ReactionTable />
        <p>{t('howto.arcane')}</p>
      </Section>
      <Section>
        <h2>{t('howto.infusionTitle')}</h2>
        <p>{t('howto.infusion', { cost: rules.infusionCost, max: rules.maxInfusions })}</p>
        <InfusionTable />
      </Section>
      <Section>
        <h2>{t('howto.magicTitle')}</h2>
        <ul>
          <li>
            <b>{t('rules:kw.echo')}:</b> {t('rules:kwHelp.echo', { value: rules.echoCostIncrease })}
          </li>
          <li>
            <b>{t('rules:kw.overcharge', { value: 'N' })}:</b> {t('rules:kwHelp.overcharge', { value: 'N' })}
          </li>
          <li>
            <b>{t('rules:kw.attunement', { value: 'N' })}:</b> {t('rules:kwHelp.attunement', { value: 'N' })}
          </li>
          <li>
            <b>{t('card.glyph')}:</b> {t('rules:kwHelp.glyph')} {t('howto.glyphs', { max: rules.maxGlyphs })}
          </li>
        </ul>
        <h2>{t('howto.keywordsTitle')}</h2>
        <KeywordTable />
      </Section>
      <Section>
        <h2>{t('howto.heroesTitle')}</h2>
        <HeroTable />
        <p>{t('howto.weapons')}</p>
        <p>{t('howto.controls')}</p>
      </Section>
    </Page>
  );
}
